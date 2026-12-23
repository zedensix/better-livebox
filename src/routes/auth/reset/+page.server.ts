import { fail, redirect } from "@sveltejs/kit";
import { z } from "zod";
import * as m from "#lib/paraglide/messages.js";
import { brokenPasswordRules } from "#lib/password.ts";
import {
	adminAccount,
	issueResetCode,
	resetPassword,
	verifyResetCode,
} from "#lib/server/auth/password-reset.ts";
import { enabledMethods } from "#lib/server/auth/sign-in-methods.ts";
import { parseForm } from "#lib/server/validation.ts";

const resetSchema = z
	.object({
		code: z.string().trim(),
		password: z.string(),
		confirmPassword: z.string(),
	})
	.refine((value) => value.password === value.confirmPassword, {
		path: ["confirmPassword"],
		error: () => m.the_passwords_dont_match(),
	});

const turnedOff = () =>
	fail(400, { error: m.password_sign_in_is_turned_off() });

export const load = () => {
	if (!enabledMethods().password) throw redirect(303, "/auth/sign-in");
};

export const actions = {
	sendCode: () => {
		if (!enabledMethods().password) return turnedOff();
		issueResetCode();
		return { sent: true };
	},
	reset: async ({ request }) => {
		if (!enabledMethods().password) return turnedOff();
		const parsed = parseForm(resetSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const admin = adminAccount();
		if (!admin || !verifyResetCode(parsed.data.code)) {
			return fail(400, {
				errors: { code: [m.this_code_is_wrong_or_has_expired()] },
			});
		}
		const broken = brokenPasswordRules(parsed.data.password, admin.email);
		if (broken.length) return fail(400, { errors: { password: broken } });
		await resetPassword(admin.id, parsed.data.password);
		throw redirect(303, "/auth/sign-in");
	},
};
