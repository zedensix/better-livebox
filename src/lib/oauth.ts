export const SCOPES = ["livebox:read", "livebox:write"] as const;
export type Scope = (typeof SCOPES)[number];
export const MCP_PATH = "/mcp";
export const API_PATH = "/api/v1";
export const AUTHORIZE_PATH = "/oauth/authorize";
export const TOKEN_PATH = "/oauth/token";

export const parseScopes = (raw: string | null | undefined): Scope[] =>
	(raw ?? "")
		.split(/\s+/)
		.filter((scope): scope is Scope =>
			(SCOPES as readonly string[]).includes(scope),
		);

export const protectedResource = (origin: string, path = MCP_PATH) => ({
	resource: `${origin}${path}`,
	authorization_servers: [origin],
	scopes_supported: SCOPES,
	bearer_methods_supported: ["header"],
	resource_name: "Better Livebox",
});

export const authorizationServer = (origin: string) => ({
	issuer: origin,
	authorization_endpoint: `${origin}${AUTHORIZE_PATH}`,
	token_endpoint: `${origin}${TOKEN_PATH}`,
	response_types_supported: ["code"],
	grant_types_supported: [
		"authorization_code",
		"refresh_token",
		"client_credentials",
	],
	code_challenge_methods_supported: ["S256"],
	token_endpoint_auth_methods_supported: [
		"none",
		"client_secret_basic",
		"client_secret_post",
	],
	scopes_supported: SCOPES,
	client_id_metadata_document_supported: true,
});

const PRIVATE_HOST =
	/^(?:localhost|.*\.localhost|.*\.local|.*\.internal|\d+\.\d+\.\d+\.\d+|\[.*\])$/i;

export function clientUrl(raw: string): URL | null {
	if (!URL.canParse(raw)) {
		return null;
	}
	const url = new URL(raw);
	return url.protocol === "https:" &&
		url.pathname !== "/" &&
		!url.hash &&
		!url.username &&
		!url.password &&
		!PRIVATE_HOST.test(url.hostname)
		? url
		: null;
}

export interface ClientDocument {
	clientId: string;
	name: string;
	logo: string;
	site: string;
	redirectUris: string[];
}

const https = (raw: unknown) =>
	typeof raw === "string" &&
	URL.canParse(raw) &&
	new URL(raw).protocol === "https:"
		? raw
		: "";

export function readClientDocument(
	raw: unknown,
	clientId: string,
): ClientDocument | string {
	const document =
		raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
	if (document.client_id !== clientId) {
		return "Le document de l'application ne porte pas son propre identifiant.";
	}
	const redirectUris = Array.isArray(document.redirect_uris)
		? document.redirect_uris.filter(
				(uri): uri is string => typeof uri === "string" && URL.canParse(uri),
			)
		: [];
	if (redirectUris.length === 0) {
		return "L'application ne déclare aucune adresse de retour.";
	}
	const name =
		typeof document.client_name === "string" && document.client_name.trim()
			? document.client_name.trim().slice(0, 80)
			: new URL(clientId).hostname;
	return {
		clientId,
		name,
		logo: https(document.logo_uri),
		site: https(document.client_uri),
		redirectUris,
	};
}

export interface AuthorizeRequest {
	clientId: string;
	redirectUri: string;
	challenge: string;
	state: string;
}

const CHALLENGE = /^[A-Za-z0-9_-]{43,128}$/;

export function readAuthorize(
	params: URLSearchParams,
	resource: string,
): AuthorizeRequest | string {
	if (params.get("response_type") !== "code") {
		return "Seul le type de réponse « code » est accepté.";
	}
	if (params.get("code_challenge_method") !== "S256") {
		return "PKCE en S256 est obligatoire.";
	}
	const challenge = params.get("code_challenge") ?? "";
	if (!CHALLENGE.test(challenge)) {
		return "Le défi PKCE est invalide.";
	}
	const asked = params.get("resource");
	if (asked && asked !== resource) {
		return "Cette application demande l'accès à un autre service.";
	}
	const clientId = params.get("client_id") ?? "";
	if (!clientUrl(clientId)) {
		return "L'identifiant de l'application doit être une adresse https.";
	}
	const redirectUri = params.get("redirect_uri") ?? "";
	if (!URL.canParse(redirectUri)) {
		return "L'adresse de retour est invalide.";
	}
	return { clientId, redirectUri, challenge, state: params.get("state") ?? "" };
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function declaresRedirect(declared: string[], asked: string): boolean {
	if (declared.includes(asked)) {
		return true;
	}
	if (!URL.canParse(asked)) {
		return false;
	}
	const url = new URL(asked);
	if (url.protocol !== "http:" || !LOOPBACK.has(url.hostname)) {
		return false;
	}
	url.port = "";
	return declared.includes(url.href);
}

const base64url = (bytes: ArrayBuffer) =>
	btoa(String.fromCharCode(...new Uint8Array(bytes)))
		.replaceAll("+", "-")
		.replaceAll("/", "_")
		.replaceAll("=", "");

export async function pkceMatches(
	verifier: string,
	challenge: string,
): Promise<boolean> {
	if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) {
		return false;
	}
	const digest = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(verifier),
	);
	return base64url(digest) === challenge;
}

export const redirectWith = (
	redirectUri: string,
	params: Record<string, string>,
): string => {
	const url = new URL(redirectUri);
	for (const [key, value] of Object.entries(params)) {
		if (value) {
			url.searchParams.set(key, value);
		}
	}
	return url.href;
};
