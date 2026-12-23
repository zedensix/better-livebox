import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { Logger } from "#lib/logger.ts";
import { getAuth } from "#lib/server/auth/auth.ts";
import { getDb } from "#lib/server/db/database.ts";
import { account, session, user } from "#lib/server/db/schema.ts";
import { hashToken } from "#lib/server/secrets.ts";

// A code printed to the server log proves whoever enters it runs this server. The page is public
// for good, unlike the setup one, so the code is too long to guess.

const logger = new Logger("PasswordReset");

const CODE_FOR = 15 * 60_000;

let challenge: { hash: string; createdAt: number } | undefined;

const live = () => challenge && Date.now() - challenge.createdAt < CODE_FOR;

/** Prints a reset code, unless the last one still works: strangers can't replace it. */
export function issueResetCode(): void {
	if (live()) return;
	const code = randomBytes(16).toString("hex");
	challenge = { hash: hashToken(code), createdAt: Date.now() };
	logger.banner([
		`Password reset code: ${code}`,
		"Enter it at /auth/reset within 15 minutes. If you didn't ask for it, ignore it.",
	]);
}

export const verifyResetCode = (code: string) =>
	Boolean(live() && challenge?.hash === hashToken(code));

/** The only account: the admin created at setup. */
export const adminAccount = () => getDb().select().from(user).limit(1).get();

/** Sets the password, signs every device out and uses the code up. */
export async function resetPassword(
	userId: string,
	password: string,
): Promise<void> {
	const { password: hasher } = await getAuth().$context;
	const hash = await hasher.hash(password);
	getDb().transaction((transaction) => {
		transaction
			.update(account)
			.set({ password: hash })
			.where(
				and(eq(account.userId, userId), eq(account.providerId, "credential")),
			)
			.run();
		transaction.delete(session).where(eq(session.userId, userId)).run();
	});
	challenge = undefined;
}
