import {
	type Handle,
	type HandleServerError,
	type ServerInit,
	sequence,
} from "@sveltejs/kit/hooks";
import { svelteKitHandler } from "better-auth/svelte-kit";
import { Logger } from "#lib/logger.ts";
import { paraglideMiddleware } from "#lib/paraglide/server.js";
import { getAuth } from "#lib/server/auth/auth.ts";
import { announceSetup } from "#lib/server/auth/setup.ts";
import { migrateDb } from "#lib/server/db/database.ts";
import { authSecret } from "#lib/server/secrets.ts";
import { serviceClient } from "#lib/server/service-client.ts";
import { building } from "$app/env";
import { APP_VERSION } from "$app/env/private";

// Public, or authenticated by an OAuth bearer token instead of an account session.
const publicPatterns = [
	/^\/favicon.ico$/,
	/^\/\.well-known\//,
	/^\/healthz$/,
	/^\/mcp$/,
	/^\/oauth\/token$/,
	/^\/api\/v1\//,
	/^\/api\/openapi\.json$/,
];

const logger = new Logger("Hooks");

export const init: ServerInit = () => {
	logger.info(`Better Livebox ${APP_VERSION}`);
	authSecret();
	migrateDb();
	announceSetup();
};

export const handleError: HandleServerError = ({ event, error }) => {
	logger.error(`Error on ${event.request.method} ${event.url.pathname}`, error);
	return {
		message: "An internal server error occurred.",
	};
};

const requestLog: Handle = async ({ event, resolve }) => {
	const start = Date.now();
	const res = await resolve(event);
	const line = `${event.request.method} ${event.url.pathname} - ${res.status} (${Date.now() - start}ms)`;
	const isAsset =
		!event.url.pathname.endsWith("/") && event.url.pathname.includes(".");
	if (res.status >= 400 && !isAsset) {
		logger.error(`Error on ${line}`);
	} else {
		logger.info(line);
	}
	return res;
};

// The cookie the language picker sets, then the browser's own languages.
const locale: Handle = ({ event, resolve }) =>
	paraglideMiddleware(event.request, ({ locale }) =>
		resolve(event, {
			transformPageChunk: ({ html }) =>
				html.replace('<html lang="en"', `<html lang="${locale}"`),
		}),
	);

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// Kit's own CSRF check is off: without a proxy header adapter-bun assumes https, so on a
// plain-HTTP LAN install `event.url.origin` never matches. Compare hosts instead.
const csrf: Handle = ({ event, resolve }) => {
	const origin = event.request.headers.get("origin");
	if (
		MUTATING.has(event.request.method) &&
		origin &&
		URL.parse(origin)?.host !== event.request.headers.get("host")
	) {
		return Response.json(
			{ message: `Cross-site ${event.request.method} requests are forbidden` },
			{ status: 403 },
		);
	}
	return resolve(event);
};

const authentication: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (publicPatterns.some((pattern) => pattern.test(path))) {
		return resolve(event);
	}

	const auth = getAuth();
	const current = await auth.api.getSession({ headers: event.request.headers });
	event.locals.user = current?.user ?? null;
	event.locals.session = current?.session ?? null;

	// Who's signed in, and the Livebox session to act with. Pages and actions gate on these themselves.
	if (event.locals.user) {
		try {
			event.locals.api = await serviceClient();
		} catch (error) {
			logger.warn("The Livebox can't be reached", error);
		}
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle = sequence(requestLog, locale, csrf, authentication);
