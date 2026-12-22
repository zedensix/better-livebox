import { eq } from "drizzle-orm";
import { getDb } from "#lib/server/db/database.ts";
import { account, passkey } from "#lib/server/db/schema.ts";
import { mailerConfigured } from "#lib/server/mailer.ts";
import { getSetting, type SsoProvider } from "#lib/server/settings.ts";

export type SignInMethods = {
	password: boolean;
	passkey: boolean;
	magicLink: boolean;
	emailCode: boolean;
	sso: Pick<SsoProvider, "id" | "name">[];
};

/** The sign-in methods an admin left on, with only the enabled providers. Email links and codes count only while email works. */
export function enabledMethods(): SignInMethods {
	const email = mailerConfigured();
	return {
		password: getSetting("passwordSignIn"),
		passkey: getSetting("passkeySignIn"),
		magicLink: getSetting("magicLinkSignIn") && email,
		emailCode: getSetting("emailCodeSignIn") && email,
		sso: getSetting("ssoProviders")
			.filter((provider) => provider.enabled)
			.map(({ id, name }) => ({ id, name })),
	};
}

/** Which of `methods` the account `userId` could sign in with right now. */
export function usableMethods(
	userId: string,
	methods: SignInMethods,
): string[] {
	const db = getDb();
	const usable: string[] = [];
	if (methods.password) usable.push("password");
	if (
		methods.passkey &&
		db
			.select({ id: passkey.id })
			.from(passkey)
			.where(eq(passkey.userId, userId))
			.get()
	) {
		usable.push("passkey");
	}
	const linked = db
		.select({ providerId: account.providerId })
		.from(account)
		.where(eq(account.userId, userId))
		.all()
		.map((row) => row.providerId);
	if (methods.sso.some((provider) => linked.includes(provider.id))) {
		usable.push("sso");
	}
	if (methods.magicLink || methods.emailCode) usable.push("email");
	return usable;
}

/** A URL-safe id for a provider name, used in its callback URL. */
export const providerSlug = (name: string) =>
	name
		.toLowerCase()
		.normalize("NFKD")
		.replaceAll(/\p{Diacritic}/gu, "")
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/^-|-$/g, "")
		.slice(0, 40) || "sso";
