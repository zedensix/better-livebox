import * as m from "#lib/paraglide/messages.js";
import {
	createLiveboxClient,
	type LiveboxClient,
} from "#lib/server/api/index.ts";
import type { LiveboxSession } from "#lib/server/api/types.ts";
import { liveboxCredentials } from "#lib/server/livebox-credentials.ts";

// The one Livebox session every page, the REST API and MCP act through: people sign in to the
// app with their own account, and the app signs in to the Livebox with the stored admin password.
let session: (LiveboxSession & { url: string }) | undefined;
let signingIn: Promise<LiveboxSession & { url: string }> | undefined;
let checkedAt = 0;
const CHECK_EVERY = 60_000;

export const serviceAvailable = () => liveboxCredentials() !== null;

/** Drops the session, after the credentials change. */
export function forgetServiceSession(): void {
	session = undefined;
}

/** Signs in to the Livebox at `url` with `password`, returning the error to show when it refuses. */
export async function tryLiveboxSignIn(
	url: string,
	password: string,
): Promise<string | undefined> {
	try {
		const code = await createLiveboxClient({ baseUrl: url }).signin(
			"admin",
			password,
		);
		if (code === 200) return undefined;
		return code === 401
			? m.the_livebox_refuses_this_password()
			: m.livebox_answered({ code });
	} catch {
		return m.livebox_unreachable({ url });
	}
}

async function signIn() {
	const credentials = liveboxCredentials();
	if (!credentials) {
		throw new Error(
			"No Livebox password: finish the setup or set ADMIN_PASSWORD.",
		);
	}
	session = undefined;
	const client = createLiveboxClient({ baseUrl: credentials.url });
	const code = await client.signin("admin", credentials.password);
	const contextId = client.getContextId();
	if (code !== 200 || !contextId) {
		throw new Error(`The Livebox refused the sign-in (${code}).`);
	}
	session = {
		url: credentials.url,
		contextId,
		cookies: client.getSessionCookies(),
	};
	checkedAt = Date.now();
	return session;
}

// Calls denied at the same time share one sign-in.
function newSession() {
	signingIn ??= signIn().finally(() => {
		signingIn = undefined;
	});
	return signingIn;
}

const isAlive = (candidate: LiveboxSession & { url: string }) =>
	createLiveboxClient({
		baseUrl: candidate.url,
		session: candidate,
	}).isAuthenticated();

async function renewSession(deniedContextId: string) {
	if (session?.contextId === deniedContextId && (await isAlive(session))) {
		return undefined;
	}
	if (session && session.contextId !== deniedContextId) return session;
	return newSession();
}

export async function serviceClient(): Promise<LiveboxClient> {
	let current = session;
	if (!current || current.url !== liveboxCredentials()?.url) {
		current = await newSession();
	} else if (Date.now() - checkedAt >= CHECK_EVERY) {
		if (await isAlive(current)) checkedAt = Date.now();
		else current = await newSession();
	}
	return createLiveboxClient({
		baseUrl: current.url,
		session: current,
		renewSession,
	});
}
