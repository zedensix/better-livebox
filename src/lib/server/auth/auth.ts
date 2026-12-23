import { passkey } from "@better-auth/passkey";
import { passwordMaxLength, passwordMinLength } from "@zedensix/ui/password";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP, genericOAuth, magicLink } from "better-auth/plugins";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { Logger } from "#lib/logger.ts";
import * as m from "#lib/paraglide/messages.js";
import { getDb } from "#lib/server/db/database.ts";
import * as schema from "#lib/server/db/schema.ts";
import { emails, mailerConfigured, send } from "#lib/server/mailer.ts";
import { authSecret, decrypt } from "#lib/server/secrets.ts";
import { getSetting, type SsoProvider } from "#lib/server/settings.ts";
import { dev } from "$app/env";
import { ORIGIN } from "$app/env/private";
import { getRequestEvent } from "$app/server";

const logger = new Logger("Auth");

const passkeySignInPaths = new Set([
	"/passkey/generate-authenticate-options",
	"/passkey/verify-authentication",
]);
const magicLinkPaths = new Set(["/sign-in/magic-link", "/magic-link/verify"]);
const emailCodePaths = new Set([
	"/email-otp/send-verification-otp",
	"/sign-in/email-otp",
]);

// What the browser may call on /api/auth directly; everything else goes through form actions with their own limits.
const browserPaths = [
	"/callback/",
	"/magic-link/verify",
	"/passkey/",
	"/get-session",
	"/sign-out",
	"/error",
	"/ok",
];

type MiddlewareContext = Parameters<
	Parameters<typeof createAuthMiddleware>[0]
>[0];

/** The public origin: ORIGIN when set (needed on plain HTTP, where the server would assume https), else the request's. */
export function publicOrigin(): string | undefined {
	if (ORIGIN && !dev) return ORIGIN;
	try {
		return getRequestEvent().url.origin;
	} catch {
		return undefined;
	}
}

let instance: { auth: Auth; key: string } | undefined;

/** The better-auth instance, rebuilt when an admin changes the single sign-on providers or the origin changes. */
export function getAuth(): Auth {
	const providers = getSetting("ssoProviders");
	const origin = publicOrigin();
	const key = JSON.stringify([providers, origin]);
	if (instance?.key !== key) {
		instance = { auth: build(providers, origin), key };
	}
	return instance.auth;
}

function build(providers: SsoProvider[], origin: string | undefined) {
	return betterAuth({
		appName: "Better Livebox",
		baseURL: origin,
		trustedOrigins: origin ? [origin] : [],
		secret: authSecret(),
		database: drizzleAdapter(getDb(), { provider: "sqlite", schema }),
		session: { expiresIn: 30 * 24 * 60 * 60, freshAge: 15 * 60 },
		rateLimit: { enabled: !dev, window: 60, max: 100 },
		advanced: { useSecureCookies: !dev && !origin?.startsWith("http://") },
		account: { accountLinking: { enabled: true } },
		emailAndPassword: {
			enabled: true,
			autoSignIn: true,
			minPasswordLength: passwordMinLength,
			maxPasswordLength: passwordMaxLength,
		},
		disabledPaths: [
			"/token",
			"/sign-up/email",
			"/request-password-reset",
			"/reset-password",
			"/email-otp/verify-email",
			"/email-otp/request-password-reset",
			"/email-otp/reset-password",
			"/email-otp/request-email-change",
			"/email-otp/change-email",
			"/forget-password/email-otp",
		],
		hooks: { before: createAuthMiddleware(guard) },
		onAPIError: { errorURL: "/auth/sign-in" },
		telemetry: { enabled: false },
		logger: {
			log: (level, message, ...args) => {
				if (!message.includes("Base URL is not set")) {
					logger[level](message, ...args);
				}
			},
		},
		plugins: [
			passkey({ rpName: "Better Livebox" }),
			magicLink({
				disableSignUp: true,
				expiresIn: 600,
				sendMagicLink: ({ email, url }) => {
					send(emails.magicLink(email, url));
					return Promise.resolve();
				},
			}),
			emailOTP({
				disableSignUp: true,
				otpLength: 6,
				expiresIn: 600,
				allowedAttempts: 5,
				sendVerificationOTP: ({ email, otp, type }) => {
					if (type === "sign-in") send(emails.signInCode(email, otp));
					return Promise.resolve();
				},
			}),
			genericOAuth({
				config: providers.map((provider) => ({
					providerId: provider.id,
					name: provider.name,
					discoveryUrl: provider.discoveryUrl,
					clientId: provider.clientId,
					clientSecret: decrypt(provider.encryptedClientSecret),
					scopes: ["openid", "email", "profile"],
					pkce: true,
					// Only the admin account exists: SSO signs into it by email, never creates one.
					disableImplicitSignUp: true,
				})),
			}),
			sveltekitCookies(getRequestEvent),
		],
	});
}

export type Auth = ReturnType<typeof build>;
export type Session = Auth["$Infer"]["Session"];

/** Refuses what the browser has no reason to call and sign-in methods an admin turned off. */
async function guard(context: MiddlewareContext): Promise<void> {
	const error = refusal(context);
	if (!error) return;
	const browsing =
		context.request?.method === "GET" &&
		(context.request.headers.get("accept") ?? "").includes("text/html");
	if (browsing) {
		throw context.redirect(
			`/auth/sign-in?error=${error.status === "NOT_FOUND" ? "not_found" : "method_off"}`,
		);
	}
	throw error;
}

const turnedOff = () =>
	new APIError("FORBIDDEN", {
		message: m.sign_in_method_off(),
	});

function refusal(context: MiddlewareContext): APIError | undefined {
	if (
		context.request &&
		!browserPaths.some((path) => context.path.startsWith(path))
	) {
		return new APIError("NOT_FOUND", { message: "Not found." });
	}
	const body = context.body as
		| { provider?: unknown; type?: unknown }
		| undefined;
	if (magicLinkPaths.has(context.path)) {
		return getSetting("magicLinkSignIn") && mailerConfigured()
			? undefined
			: turnedOff();
	}
	if (emailCodePaths.has(context.path)) {
		if (body?.type !== undefined && body.type !== "sign-in") return turnedOff();
		return getSetting("emailCodeSignIn") && mailerConfigured()
			? undefined
			: turnedOff();
	}
	if (context.path === "/sign-in/email" && !getSetting("passwordSignIn")) {
		return turnedOff();
	}
	if (passkeySignInPaths.has(context.path) && !getSetting("passkeySignIn")) {
		return turnedOff();
	}
	if (
		context.path === "/sign-in/social" ||
		context.path.startsWith("/callback/")
	) {
		const providerId = context.path.startsWith("/callback/")
			? (context.params?.id ?? "")
			: String(body?.provider ?? "");
		const provider = getSetting("ssoProviders").find(
			(entry) => entry.id === providerId,
		);
		if (!provider?.enabled) return turnedOff();
	}
	return undefined;
}
