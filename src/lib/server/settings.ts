import { eq } from "drizzle-orm";
import { getDb } from "#lib/server/db/database.ts";
import { setting } from "#lib/server/db/schema.ts";

export const smtpSecurityModes = ["tls", "starttls", "none"] as const;

export type SmtpSettings = {
	host: string;
	port: number;
	security: (typeof smtpSecurityModes)[number];
	username: string;
	encryptedPassword: string;
	fromAddress: string;
	fromName: string;
};

export type SsoProvider = {
	id: string;
	name: string;
	discoveryUrl: string;
	clientId: string;
	encryptedClientSecret: string;
	enabled: boolean;
};

export type LiveboxSettings = { url: string; encryptedPassword: string };

export type SettingValues = {
	passwordSignIn: boolean;
	passkeySignIn: boolean;
	magicLinkSignIn: boolean;
	emailCodeSignIn: boolean;
	ssoProviders: SsoProvider[];
	smtp: SmtpSettings | null;
	livebox: LiveboxSettings | null;
};

const defaults: SettingValues = {
	passwordSignIn: true,
	passkeySignIn: true,
	magicLinkSignIn: false,
	emailCodeSignIn: false,
	ssoProviders: [],
	smtp: null,
	livebox: null,
};

export function getSetting<Key extends keyof SettingValues>(
	key: Key,
): SettingValues[Key] {
	const row = getDb()
		.select({ value: setting.value })
		.from(setting)
		.where(eq(setting.key, key))
		.get();
	return row ? (row.value as SettingValues[Key]) : defaults[key];
}

/** Stores `value` for `key`; `null` puts the default back. */
export function setSetting<Key extends keyof SettingValues>(
	key: Key,
	value: SettingValues[Key],
): void {
	if (value === null) {
		getDb().delete(setting).where(eq(setting.key, key)).run();
		return;
	}
	getDb()
		.insert(setting)
		.values({ key, value })
		.onConflictDoUpdate({
			target: setting.key,
			set: { value, updatedAt: new Date() },
		})
		.run();
}
