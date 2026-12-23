import { and, desc, eq, gt, isNull, lt, max, min, or } from "drizzle-orm";
import { Logger } from "#lib/logger.ts";
import {
	type ClientDocument,
	clientUrl,
	parseScopes,
	pkceMatches,
	readClientDocument,
	type Scope,
} from "#lib/oauth.ts";
import * as m from "#lib/paraglide/messages.js";
import { getDb } from "#lib/server/db/database.ts";
import { oauthApp, oauthGrant } from "#lib/server/db/schema.ts";

const logger = new Logger("OAuth");

const CODE_FOR = 60_000;
const ACCESS_FOR = 60 * 60_000;
const REFRESH_FOR = 30 * 24 * 60 * 60_000;
const MAX_DOCUMENT = 20_000;

const hashOf = (token: string) =>
	new Bun.CryptoHasher("sha256").update(token).digest("hex");

const secret = () =>
	Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");

// ============================================
// Registered apps (client_credentials)
// ============================================

export type OAuthApp = {
	id: string;
	name: string;
	clientId: string;
	scopes: Scope[];
	createdAt: number;
	lastUsedAt: number | null;
};

const toApp = (row: typeof oauthApp.$inferSelect): OAuthApp => ({
	id: row.id,
	name: row.name,
	clientId: row.clientId,
	scopes: parseScopes(row.scopes),
	createdAt: row.createdAt.getTime(),
	lastUsedAt: row.lastUsedAt?.getTime() ?? null,
});

export function createApp(
	name: string,
	scopes: Scope[],
): { app: OAuthApp; clientSecret: string } {
	const clientSecret = secret();
	const row = getDb()
		.insert(oauthApp)
		.values({
			id: crypto.randomUUID(),
			name,
			clientId: `blb_${secret().slice(0, 24)}`,
			secretHash: hashOf(clientSecret),
			scopes: scopes.join(" "),
		})
		.returning()
		.get();
	return { app: toApp(row), clientSecret };
}

export const listApps = (): OAuthApp[] =>
	getDb()
		.select()
		.from(oauthApp)
		.orderBy(desc(oauthApp.createdAt))
		.all()
		.map(toApp);

export function deleteApp(id: string): void {
	const db = getDb();
	const app = db.select().from(oauthApp).where(eq(oauthApp.id, id)).get();
	if (!app) return;
	db.delete(oauthGrant).where(eq(oauthGrant.clientId, app.clientId)).run();
	db.delete(oauthApp).where(eq(oauthApp.id, id)).run();
}

// ============================================
// Grants (issued tokens)
// ============================================

export type Tokens = {
	access_token: string;
	token_type: "Bearer";
	expires_in: number;
	refresh_token?: string;
	scope: string;
};

export type Grant = {
	clientId: string;
	clientName: string;
	scopes: Scope[];
};

export type ConnectedClient = {
	clientId: string;
	clientName: string;
	kind: "app" | "mcp";
	scopes: Scope[];
	createdAt: number;
	lastUsedAt: number | null;
};

function issue(
	client: { clientId: string; clientName: string },
	kind: "app" | "mcp",
	scopes: Scope[],
	withRefresh: boolean,
): Tokens {
	const access = secret();
	const refresh = withRefresh ? secret() : null;
	const now = new Date();
	const db = getDb();
	db.delete(oauthGrant)
		.where(
			and(
				lt(oauthGrant.accessExpiresAt, now),
				or(
					isNull(oauthGrant.refreshExpiresAt),
					lt(oauthGrant.refreshExpiresAt, now),
				),
			),
		)
		.run();
	db.insert(oauthGrant)
		.values({
			id: crypto.randomUUID(),
			clientId: client.clientId,
			clientName: client.clientName,
			kind,
			scopes: scopes.join(" "),
			accessHash: hashOf(access),
			accessExpiresAt: new Date(now.getTime() + ACCESS_FOR),
			refreshHash: refresh ? hashOf(refresh) : null,
			refreshExpiresAt: refresh ? new Date(now.getTime() + REFRESH_FOR) : null,
		})
		.run();
	return {
		access_token: access,
		token_type: "Bearer",
		expires_in: ACCESS_FOR / 1000,
		...(refresh ? { refresh_token: refresh } : {}),
		scope: scopes.join(" "),
	};
}

export function checkAccess(access: string): Grant | null {
	if (!access) return null;
	const now = new Date();
	const row = getDb()
		.update(oauthGrant)
		.set({ lastUsedAt: now })
		.where(
			and(
				eq(oauthGrant.accessHash, hashOf(access)),
				gt(oauthGrant.accessExpiresAt, now),
			),
		)
		.returning({
			clientId: oauthGrant.clientId,
			clientName: oauthGrant.clientName,
			scopes: oauthGrant.scopes,
		})
		.get();
	return row ? { ...row, scopes: parseScopes(row.scopes) } : null;
}

export function listConnectedClients(): ConnectedClient[] {
	const createdAt = min(oauthGrant.createdAt);
	return getDb()
		.select({
			clientId: oauthGrant.clientId,
			clientName: oauthGrant.clientName,
			scopes: oauthGrant.scopes,
			createdAt,
			lastUsedAt: max(oauthGrant.lastUsedAt),
		})
		.from(oauthGrant)
		.where(
			and(
				eq(oauthGrant.kind, "mcp"),
				gt(oauthGrant.refreshExpiresAt, new Date()),
			),
		)
		.groupBy(oauthGrant.clientId)
		.orderBy(desc(createdAt))
		.all()
		.map((row) => ({
			clientId: row.clientId,
			clientName: row.clientName,
			kind: "mcp" as const,
			scopes: parseScopes(row.scopes),
			createdAt: row.createdAt?.getTime() ?? 0,
			lastUsedAt: row.lastUsedAt?.getTime() ?? null,
		}));
}

export function revokeClient(clientId: string): void {
	getDb().delete(oauthGrant).where(eq(oauthGrant.clientId, clientId)).run();
}

// ============================================
// client_credentials
// ============================================

export function clientCredentials(
	clientId: string,
	clientSecret: string,
	asked: Scope[],
): Tokens | null {
	const db = getDb();
	const app = db
		.select()
		.from(oauthApp)
		.where(eq(oauthApp.clientId, clientId))
		.get();
	if (!app || app.secretHash !== hashOf(clientSecret)) return null;
	db.update(oauthApp)
		.set({ lastUsedAt: new Date() })
		.where(eq(oauthApp.id, app.id))
		.run();
	const allowed = parseScopes(app.scopes);
	const scopes = asked.length
		? asked.filter((scope) => allowed.includes(scope))
		: allowed;
	if (scopes.length === 0) return null;
	return issue({ clientId, clientName: app.name }, "app", scopes, false);
}

// ============================================
// authorization_code + PKCE (CIMD clients)
// ============================================

type PendingCode = {
	client: ClientDocument;
	redirectUri: string;
	challenge: string;
	scopes: Scope[];
	expiresAt: number;
};

const codes = new Map<string, PendingCode>();

export async function fetchClient(
	clientId: string,
): Promise<ClientDocument | string> {
	const url = clientUrl(clientId);
	if (!url) {
		return m.the_applications_id_must_be_a_public();
	}
	try {
		const response = await fetch(url.href, {
			redirect: "error",
			headers: { accept: "application/json" },
			signal: AbortSignal.timeout(5000),
		});
		const body = response.ok ? await response.text() : "";
		if (!body || body.length > MAX_DOCUMENT) {
			return m.the_applications_document_is_missing_or_too();
		}
		return readClientDocument(JSON.parse(body), clientId);
	} catch (error) {
		logger.warn(
			`Could not read the OAuth client document of ${url.host}`,
			error,
		);
		return m.the_applications_document_doesnt_answer();
	}
}

export function createCode(input: Omit<PendingCode, "expiresAt">): string {
	const now = Date.now();
	for (const [hash, pending] of codes) {
		if (pending.expiresAt < now) codes.delete(hash);
	}
	const code = secret();
	codes.set(hashOf(code), { ...input, expiresAt: now + CODE_FOR });
	return code;
}

export async function exchangeCode(input: {
	code: string;
	verifier: string;
	clientId: string;
	redirectUri: string;
}): Promise<Tokens | null> {
	const hash = hashOf(input.code);
	const found = codes.get(hash);
	codes.delete(hash);
	if (
		!found ||
		found.expiresAt < Date.now() ||
		found.client.clientId !== input.clientId ||
		found.redirectUri !== input.redirectUri ||
		!(await pkceMatches(input.verifier, found.challenge))
	) {
		return null;
	}
	return issue(
		{ clientId: found.client.clientId, clientName: found.client.name },
		"mcp",
		found.scopes,
		true,
	);
}

export function refreshGrant(refresh: string, clientId: string): Tokens | null {
	const row = getDb()
		.delete(oauthGrant)
		.where(
			and(
				eq(oauthGrant.refreshHash, hashOf(refresh)),
				eq(oauthGrant.clientId, clientId),
				gt(oauthGrant.refreshExpiresAt, new Date()),
			),
		)
		.returning({
			clientId: oauthGrant.clientId,
			clientName: oauthGrant.clientName,
			scopes: oauthGrant.scopes,
		})
		.get();
	if (!row) return null;
	return issue(
		{ clientId: row.clientId, clientName: row.clientName },
		"mcp",
		parseScopes(row.scopes),
		true,
	);
}
