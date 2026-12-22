import createClient, { type Client, type Middleware } from "openapi-fetch";
import { Logger } from "#lib/logger.ts";
import type {
	LiveboxClientOptions,
	LiveboxSession,
	WSQueryProps,
} from "#lib/server/api/types.ts";
import type { paths } from "./model";

export const TTL_SHORT = 30_000; // 30s — status/device list
export const TTL_MEDIUM = 60_000; // 1m — wifi/guest/reboot state
export const TTL_LONG = 300_000; // 5m — config rarely changes

const PERMISSION_DENIED = 13;

// Shared across all instances within the same server process
const sharedCache = new Map<string, { value: unknown; expiresAt: number }>();

export abstract class LiveboxBaseClient {
	protected readonly logger = new Logger("LiveboxClient");
	private client: Client<paths>;
	private contextId: string | null = null;
	private cookies: string[] = [];
	private baseUrl: string;
	private renewSession: LiveboxClientOptions["renewSession"];

	constructor(options: LiveboxClientOptions = {}) {
		this.baseUrl = options.baseUrl ?? "http://192.168.1.1";
		this.renewSession = options.renewSession;

		if (options.session) this.useSession(options.session);

		this.client = createClient<paths>({ baseUrl: this.baseUrl });

		const cookieMiddleware: Middleware = {
			onRequest: async ({ request }) => {
				if (this.cookies.length > 0) {
					request.headers.set("Cookie", this.cookies.join("; "));
				}
				return request;
			},
			onResponse: async ({ response }) => {
				const setCookie = response.headers.getSetCookie?.();
				if (setCookie && setCookie.length > 0) {
					this.storeCookies(setCookie);
				}
				return response;
			},
		};

		this.client.use(cookieMiddleware);
	}

	private useSession(session: LiveboxSession): void {
		this.contextId = session.contextId;
		this.cookies = session.cookies.split("; ").filter(Boolean);
	}

	/** Swaps a dead session for a new one; false when the session wasn't the problem. */
	protected async recoverSession(
		deniedContextId: string | null,
	): Promise<boolean> {
		if (!this.renewSession || !deniedContextId) return false;
		const session = await this.renewSession(deniedContextId);
		if (!session) return false;
		this.useSession(session);
		return true;
	}

	public getContextId(): string | null {
		return this.contextId;
	}

	public getSessionCookies(): string {
		return this.cookies.join("; ");
	}

	private storeCookies(setCookieHeaders: string[]): void {
		for (const header of setCookieHeaders) {
			const match = header.match(/^([^=]+)=([^;]*)/);
			if (match) {
				const cookieName = match[1];
				const cookieValue = `${match[1]}=${match[2]}`;
				const existingIndex = this.cookies.findIndex((c) =>
					c.startsWith(`${cookieName}=`),
				);
				if (existingIndex >= 0) {
					this.cookies[existingIndex] = cookieValue;
				} else {
					this.cookies.push(cookieValue);
				}
			}
		}
	}

	// ============================================
	// Cache
	// ============================================

	private cacheKey(props: WSQueryProps): string {
		return `${props.service}:${props.method ?? "get"}:${JSON.stringify(props.parameters ?? {})}`;
	}

	// biome-ignore lint/suspicious/noExplicitAny: General cached call handler
	protected async cachedCall<T = any>(
		ttl: number,
		props: WSQueryProps,
		read: "result" | "data" = "result",
	): Promise<T> {
		const key = `${read}:${this.cacheKey(props)}`;
		const entry = sharedCache.get(key);
		if (entry && Date.now() < entry.expiresAt) {
			this.logger.debug(`Cache hit: ${key}`);
			return entry.value as T;
		}
		const value =
			read === "data"
				? await this.callData<T>(props)
				: await this.call<T>(props);
		sharedCache.set(key, { value, expiresAt: Date.now() + ttl });
		return value;
	}

	protected invalidateEntry(props: WSQueryProps): void {
		sharedCache.delete(`result:${this.cacheKey(props)}`);
		sharedCache.delete(`data:${this.cacheKey(props)}`);
	}

	public clearCache(): void {
		sharedCache.clear();
	}

	// ============================================
	// Auth
	// ============================================

	async signin(
		username: string,
		password: string,
	): Promise<200 | 401 | 500 | 503 | 504> {
		this.contextId = null;
		this.cookies = [];
		sharedCache.clear();

		const response = await fetch(`${this.baseUrl}/ws`, {
			method: "POST",
			headers: {
				Accept: "*/*",
				Authorization: "X-Sah-Login",
				"Content-Type": "application/x-sah-ws-4-call+json",
			},
			body: JSON.stringify({
				service: "sah.Device.Information",
				method: "createContext",
				parameters: { applicationName: "so_sdkut", username, password },
			}),
		});

		const setCookies = response.headers.getSetCookie?.() ?? [];
		if (setCookies.length > 0) {
			this.storeCookies(setCookies);
		} else {
			const setCookieHeader = response.headers.get("set-cookie");
			if (setCookieHeader) {
				const cookies = setCookieHeader.split(/,(?=\s*[^;,]+=[^;,]+)/);
				this.storeCookies(cookies);
			}
		}

		const data = (await response.json()) as {
			data?: { contextID?: string };
			errors?: Array<{ error: number; description: string }>;
		};

		if (data.data?.contextID) {
			this.contextId = data.data.contextID;
			try {
				await this.getTime();
				this.logger.debug("✅ Authenticated! Context ID:", this.contextId);
				return 200;
			} catch (e) {
				this.logger.warn("❌ Session verification failed:", e);
				this.contextId = null;
				this.cookies = [];
				if (e instanceof Error && e.message.includes("HTTP Error: 503"))
					return 503;
				if (e instanceof Error && e.message.includes("HTTP Error: 504"))
					return 504;
				return 500;
			}
		}

		this.logger.error("❌ Authentication failed:", data);
		return 401;
	}

	async isAuthenticated(): Promise<boolean> {
		if (!this.contextId || this.cookies.length === 0) return false;
		try {
			await this.getTime();
			return true;
		} catch (e) {
			this.logger.warn("❌ Session verification failed:", e);
			return false;
		}
	}

	private getAuthHeaders(): Record<string, string> {
		if (!this.contextId) {
			throw new Error("Not authenticated. Call signin() first.");
		}
		const headers: Record<string, string> = {
			Accept: "*/*",
			Authorization: `X-Sah ${this.contextId}`,
			"Content-Type": "application/x-sah-ws-4-call+json; charset=UTF-8",
			"X-Context": this.contextId,
		};
		if (this.cookies.length > 0) {
			headers.Cookie = this.cookies.join("; ");
		}
		return headers;
	}

	// biome-ignore lint/suspicious/noExplicitAny: General call handler
	async call<T = any>(props: WSQueryProps): Promise<T> {
		const json = await this.send<T>(props);
		return (json.status ?? json.data) as T;
	}

	// Some services (NMC.getWANStatus) answer `status: true` and put the details in `data`.
	// biome-ignore lint/suspicious/noExplicitAny: General call handler
	async callData<T = any>(props: WSQueryProps): Promise<T> {
		const json = await this.send<T>(props);
		return json.data as T;
	}

	private async post<T>({
		method = "get",
		service,
		parameters = {},
	}: WSQueryProps): Promise<{
		status?: T;
		data?: T;
		errors?: Array<{ error: number; description: string; info?: string }>;
	}> {
		// Parameters stay out of the log: they can hold the Wi-Fi password.
		this.logger.info(`Calling Livebox service: ${service}.${method}`);

		const response = await fetch(`${this.baseUrl}/ws`, {
			method: "POST",
			headers: this.getAuthHeaders(),
			body: JSON.stringify({
				service: `sysbus.${service}`,
				method,
				parameters,
			}),
		});

		if (!response.ok) {
			throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
		}

		return response.json();
	}

	private async send<T>(
		props: WSQueryProps,
	): Promise<{ status?: T; data?: T }> {
		const contextId = this.contextId;
		let json = await this.post<T>(props);
		if (
			json.errors?.[0]?.error === PERMISSION_DENIED &&
			(await this.recoverSession(contextId))
		) {
			json = await this.post<T>(props);
		}

		if (json.errors && json.errors.length > 0) {
			const firstError = json.errors[0];
			if (!firstError) throw new Error("Unknown Livebox API error");
			if (firstError.error === PERMISSION_DENIED) {
				this.logger.error("❌ Permission denied - session may have expired");
				throw new Error(
					`Permission denied: ${firstError.info || "Invalid session"}`,
				);
			}
			throw new Error(
				`Livebox API Error: ${firstError.description} (${firstError.info})`,
			);
		}

		return json;
	}

	async getTime() {
		return this.call({ service: "Time", method: "getTime" });
	}
}
