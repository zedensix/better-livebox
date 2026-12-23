import { fail, redirect } from "@sveltejs/kit";
import { APIError } from "better-auth/api";
import { z } from "zod";
import * as m from "#lib/paraglide/messages.js";
import { getAuth } from "#lib/server/auth/auth.ts";
import { safeRedirectTarget } from "#lib/server/auth/redirect.ts";
import { enabledMethods } from "#lib/server/auth/sign-in-methods.ts";
import { RateLimiter } from "#lib/server/rate-limit.ts";
import { parseForm } from "#lib/server/validation.ts";

const passwordAttempts = new RateLimiter(10, 15 * 60_000);
const addressAttempts = new RateLimiter(50, 15 * 60_000);
const emailsPerRecipient = new RateLimiter(3, 15 * 60_000);
const emailsPerClient = new RateLimiter(20, 60 * 60_000);

const email = z
	.string()
	.trim()
	.toLowerCase()
	.pipe(z.email({ error: () => m.enter_a_valid_email() }));
const passwordSchema = z.object({
	email,
	password: z
		.string()
		.min(1, { error: () => m.enter_your_password() })
		.max(128),
});
const emailSchema = z.object({ email });
const codeSchema = z.object({
	email,
	code: z
		.string()
		.trim()
		.regex(/^\d{3}[- ]?\d{3}$/, { error: () => m.enter_the_6_digit_code() })
		.transform((code) => code.replace(/[- ]/, "")),
});
const ssoSchema = z.object({ provider: z.string().min(1) });

const turnedOff = () => fail(400, { error: m.sign_in_method_off() });

function mayEmail(recipient: string, client: string): boolean {
	if (emailsPerRecipient.blocked(recipient) || emailsPerClient.blocked(client))
		return false;
	emailsPerRecipient.hit(recipient);
	emailsPerClient.hit(client);
	return true;
}

export const load = () => ({ methods: enabledMethods() });

export const actions = {
	password: async ({ getClientAddress, request, url }) => {
		const parsed = parseForm(passwordSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const account = parsed.data.email;
		const address = getClientAddress();
		if (passwordAttempts.blocked(account) || addressAttempts.blocked(address)) {
			return fail(429, { error: m.too_many_tries_wait_15_minutes() });
		}
		try {
			await getAuth().api.signInEmail({
				body: parsed.data,
				headers: request.headers,
			});
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
			passwordAttempts.hit(account);
			addressAttempts.hit(address);
			return fail(400, {
				error:
					error.status === "FORBIDDEN"
						? error.message
						: m.wrong_email_or_password(),
			});
		}
		passwordAttempts.reset(account);
		throw redirect(303, safeRedirectTarget(url));
	},
	emailLink: async ({ getClientAddress, request, url }) => {
		if (!enabledMethods().magicLink) return turnedOff();
		const parsed = parseForm(emailSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		if (!mayEmail(parsed.data.email, getClientAddress())) {
			return fail(429, {
				error: m.too_many_emails_requested_try_again_later(),
			});
		}
		try {
			await getAuth().api.signInMagicLink({
				body: {
					email: parsed.data.email,
					callbackURL: safeRedirectTarget(url),
					errorCallbackURL: "/auth/sign-in?link=expired",
				},
				headers: request.headers,
			});
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
			return fail(400, {
				error: m.the_link_couldnt_be_sent_try_again(),
			});
		}
		return { linkSent: parsed.data.email };
	},
	emailCode: async ({ getClientAddress, request }) => {
		if (!enabledMethods().emailCode) return turnedOff();
		const parsed = parseForm(emailSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		if (!mayEmail(parsed.data.email, getClientAddress())) {
			return fail(429, {
				error: m.too_many_emails_requested_try_again_later(),
			});
		}
		try {
			await getAuth().api.sendVerificationOTP({
				body: { email: parsed.data.email, type: "sign-in" },
				headers: request.headers,
			});
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
			return fail(400, {
				error: m.the_code_couldnt_be_sent_try_again(),
			});
		}
		return { codeSent: parsed.data.email };
	},
	verifyCode: async ({ request, url }) => {
		if (!enabledMethods().emailCode) return turnedOff();
		const parsed = parseForm(codeSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		try {
			await getAuth().api.signInEmailOTP({
				body: { email: parsed.data.email, otp: parsed.data.code },
				headers: request.headers,
			});
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
			return fail(400, {
				errors: { code: [m.this_code_is_wrong_or_has_expired()] },
			});
		}
		throw redirect(303, safeRedirectTarget(url));
	},
	sso: async ({ request, url }) => {
		const parsed = parseForm(ssoSchema, await request.formData());
		if (
			!parsed.success ||
			!enabledMethods().sso.some(
				(provider) => provider.id === parsed.data.provider,
			)
		) {
			return turnedOff();
		}
		let target: string | undefined;
		try {
			const result = await getAuth().api.signInSocial({
				body: {
					provider: parsed.data.provider,
					callbackURL: safeRedirectTarget(url),
					errorCallbackURL: "/auth/sign-in",
				},
				headers: request.headers,
			});
			target = "url" in result ? result.url : undefined;
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
		}
		if (!target) {
			return fail(400, {
				error: m.the_provider_couldnt_start_the_sign_in(),
			});
		}
		throw redirect(303, target, { external: true });
	},
};
