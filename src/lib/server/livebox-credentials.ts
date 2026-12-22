import { decrypt, encrypt } from "#lib/server/secrets.ts";
import { getSetting, setSetting } from "#lib/server/settings.ts";
import { ADMIN_PASSWORD, LIVEBOX_URL } from "$app/env/private";

export const DEFAULT_LIVEBOX_URL = "http://192.168.1.1";

/** Where the Livebox is and its admin password: the environment wins over what was entered during setup. */
export function liveboxCredentials(): { url: string; password: string } | null {
	const stored = getSetting("livebox");
	const url = LIVEBOX_URL ?? stored?.url ?? DEFAULT_LIVEBOX_URL;
	const password =
		ADMIN_PASSWORD ?? (stored ? decrypt(stored.encryptedPassword) : undefined);
	return password ? { url, password } : null;
}

export const liveboxPinnedByEnvironment = () =>
	Boolean(ADMIN_PASSWORD || LIVEBOX_URL);

export function saveLiveboxCredentials(url: string, password: string): void {
	setSetting("livebox", { url, encryptedPassword: encrypt(password) });
}
