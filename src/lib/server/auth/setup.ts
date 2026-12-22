import type { Cookies } from "@sveltejs/kit";
import { Logger } from "#lib/logger.ts";
import { getDb } from "#lib/server/db/database.ts";
import { user } from "#lib/server/db/schema.ts";
import {
	hashToken,
	randomCode,
	sign,
	verifySigned,
} from "#lib/server/secrets.ts";

// First run: a code printed to the server log proves whoever enters it runs this server,
// then a signed cookie carries them to the account form.

const logger = new Logger("Setup");

const CODE_FOR = 15 * 60_000;
const RESEND_AFTER = 60_000;
const MAX_ATTEMPTS = 5;
const TICKET = "better_livebox_setup_ticket";
const TICKET_FOR = 30 * 60_000;

let challenge:
	| { hash: string; createdAt: number; attempts: number }
	| undefined;

/** Whether this is a fresh instance: no account exists yet. */
export function setupNeeded(): boolean {
	return !getDb().select({ id: user.id }).from(user).limit(1).get();
}

/** Prints a fresh setup code; throws when one was printed less than a minute ago. */
export function issueSetupCode(): void {
	if (challenge && Date.now() - challenge.createdAt < RESEND_AFTER) {
		throw new Error(
			"Un code vient d'être affiché. Attendez une minute avant d'en demander un autre.",
		);
	}
	const code = randomCode();
	challenge = { hash: hashToken(code), createdAt: Date.now(), attempts: 0 };
	const lines = [
		`Setup code: ${code.slice(0, 3)} ${code.slice(3)} (valid 15 minutes)`,
		"Enter it at /auth/setup to create the admin account.",
	];
	const width = Math.max(...lines.map((line) => line.length)) + 4;
	logger.warn(
		[
			"",
			"#".repeat(width),
			...lines.map((line) => `# ${line.padEnd(width - 4)} #`),
			"#".repeat(width),
		].join("\n"),
	);
}

/** Checks a setup code: it's used up on success and dropped after too many wrong tries. */
export function verifySetupCode(code: string): boolean {
	if (!challenge || Date.now() - challenge.createdAt > CODE_FOR) return false;
	if (challenge.hash === hashToken(code)) {
		challenge = undefined;
		return true;
	}
	challenge.attempts += 1;
	if (challenge.attempts >= MAX_ATTEMPTS) challenge = undefined;
	return false;
}

/** At boot: says how to finish setting up a fresh instance, with a first code. */
export function announceSetup(): void {
	if (setupNeeded()) issueSetupCode();
}

export function grantSetupTicket(cookies: Cookies, url: URL): void {
	cookies.set(TICKET, sign("setup-ticket", TICKET_FOR), {
		path: "/auth",
		httpOnly: true,
		sameSite: "lax",
		secure: url.protocol === "https:",
		maxAge: TICKET_FOR / 1000,
	});
}

export const hasSetupTicket = (cookies: Cookies) =>
	verifySigned(cookies.get(TICKET), "setup-ticket");

export const clearSetupTicket = (cookies: Cookies) =>
	cookies.delete(TICKET, { path: "/auth" });
