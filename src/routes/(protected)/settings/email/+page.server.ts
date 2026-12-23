import { fail } from "@sveltejs/kit";
import { z } from "zod";
import * as m from "#lib/paraglide/messages.js";
import { signedInUser } from "#lib/server/auth/guard.ts";
import {
	enabledMethods,
	usableMethods,
} from "#lib/server/auth/sign-in-methods.ts";
import { deliver, emails } from "#lib/server/mailer.ts";
import { encrypt } from "#lib/server/secrets.ts";
import {
	getSetting,
	setSetting,
	smtpSecurityModes,
} from "#lib/server/settings.ts";
import { parseForm } from "#lib/server/validation.ts";

const smtpSchema = z.object({
	host: z
		.string()
		.trim()
		.min(1, { error: () => m.enter_the_smtp_host() })
		.regex(/^[a-zA-Z0-9.-]+$/, {
			error: () => m.enter_a_host_name_like_smtp_example(),
		}),
	port: z.coerce.number().int().min(1).max(65_535),
	security: z.enum(smtpSecurityModes),
	username: z.string().trim().max(200).default(""),
	password: z.string().max(500).optional(),
	fromAddress: z
		.string()
		.trim()
		.toLowerCase()
		.pipe(z.email({ error: () => m.enter_a_valid_email() })),
	fromName: z
		.string()
		.trim()
		.min(1, { error: () => m.enter_a_sender_name() })
		.max(80),
});

export const load = () => {
	const smtp = getSetting("smtp");
	return {
		smtp: smtp && {
			host: smtp.host,
			port: String(smtp.port),
			security: smtp.security,
			username: smtp.username,
			fromAddress: smtp.fromAddress,
			fromName: smtp.fromName,
		},
	};
};

export const actions = {
	save: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const parsed = parseForm(smtpSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const { password, ...rest } = parsed.data;
		const current = getSetting("smtp");
		setSetting("smtp", {
			...rest,
			encryptedPassword: password
				? encrypt(password)
				: (current?.encryptedPassword ?? ""),
		});
		return { saved: true };
	},
	test: async ({ locals }) => {
		if (!locals.user) return fail(401, { error: m.sign_in_again() });
		if (!getSetting("smtp"))
			return fail(400, { error: m.save_the_smtp_settings_first() });
		try {
			await deliver(emails.test(locals.user.email));
		} catch (error) {
			return fail(502, {
				error: m.smtp_refused({ error: (error as Error).message }),
			});
		}
		return { sent: locals.user.email };
	},
	remove: ({ locals }) => {
		if (!locals.user) return fail(401, { error: m.sign_in_again() });
		const next = { ...enabledMethods(), magicLink: false, emailCode: false };
		if (usableMethods(locals.user.id, next).length === 0) {
			return fail(400, {
				error: m.email_is_your_only_way_to_sign(),
			});
		}
		setSetting("smtp", null);
		setSetting("magicLinkSignIn", false);
		setSetting("emailCodeSignIn", false);
		return { removed: true };
	},
};
