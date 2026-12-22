import {
	createCipheriv,
	createDecipheriv,
	createHmac,
	hkdfSync,
	randomBytes,
	randomInt,
	timingSafeEqual,
} from "node:crypto";
import { AUTH_SECRET } from "$app/env/private";

// Encryption, hashing, signing and random values, all keyed from AUTH_SECRET.

export function authSecret(): string {
	if (!AUTH_SECRET || AUTH_SECRET.length < 32) {
		throw new Error(
			"AUTH_SECRET must be set to at least 32 characters (openssl rand -base64 32).",
		);
	}
	return AUTH_SECRET;
}

const derivedKey = (purpose: string) =>
	Buffer.from(hkdfSync("sha256", authSecret(), "better-livebox", purpose, 32));

/** Encrypts a secret for storage with AES-256-GCM. */
export function encrypt(plain: string): string {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", derivedKey("settings"), iv);
	const encrypted = Buffer.concat([
		cipher.update(plain, "utf8"),
		cipher.final(),
	]);
	return [iv, encrypted, cipher.getAuthTag()]
		.map((part) => part.toString("base64url"))
		.join(".");
}

/** Decrypts a value written by `encrypt`; throws when it was tampered with or AUTH_SECRET changed. */
export function decrypt(stored: string): string {
	const [iv, encrypted, tag] = stored
		.split(".")
		.map((part) => Buffer.from(part, "base64url"));
	if (!iv || !encrypted || !tag) throw new Error("Malformed encrypted value");
	const decipher = createDecipheriv("aes-256-gcm", derivedKey("settings"), iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
		"utf8",
	);
}

export const randomCode = () =>
	String(randomInt(0, 1_000_000)).padStart(6, "0");

export const hashToken = (value: string) =>
	createHmac("sha256", derivedKey("tokens")).update(value).digest("base64url");

/** Signs a JSON payload with an expiry, for short-lived cookies. */
export function sign(purpose: string, ttlMs: number): string {
	const body = Buffer.from(
		JSON.stringify({ purpose, expiresAt: Date.now() + ttlMs }),
	).toString("base64url");
	return `${body}.${hashToken(body)}`;
}

/** Whether `signed` came from `sign` for `purpose` and hasn't expired. */
export function verifySigned(signed: string | undefined, purpose: string) {
	const [body, signature] = signed?.split(".") ?? [];
	if (!body || !signature) return false;
	const expected = Buffer.from(hashToken(body));
	const actual = Buffer.from(signature);
	if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
		return false;
	}
	const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
	return payload.purpose === purpose && payload.expiresAt > Date.now();
}
