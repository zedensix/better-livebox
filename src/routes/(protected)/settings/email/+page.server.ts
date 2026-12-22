import { fail } from "@sveltejs/kit";
import { z } from "zod";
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
		.min(1, "Saisissez l'hôte SMTP.")
		.regex(
			/^[a-zA-Z0-9.-]+$/,
			"Saisissez un nom d'hôte, comme smtp.example.com.",
		),
	port: z.coerce.number().int().min(1).max(65_535),
	security: z.enum(smtpSecurityModes),
	username: z.string().trim().max(200).default(""),
	password: z.string().max(500).optional(),
	fromAddress: z
		.string()
		.trim()
		.toLowerCase()
		.pipe(z.email("Saisissez un e-mail valide.")),
	fromName: z.string().trim().min(1, "Saisissez un nom d'expéditeur.").max(80),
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
		if (!locals.user) return fail(401, { error: "Reconnectez-vous." });
		if (!getSetting("smtp"))
			return fail(400, { error: "Enregistrez d'abord les réglages SMTP." });
		try {
			await deliver(emails.test(locals.user.email));
		} catch (error) {
			return fail(502, {
				error: `Le serveur SMTP a refusé : ${(error as Error).message}`,
			});
		}
		return { sent: locals.user.email };
	},
	remove: ({ locals }) => {
		if (!locals.user) return fail(401, { error: "Reconnectez-vous." });
		const next = { ...enabledMethods(), magicLink: false, emailCode: false };
		if (usableMethods(locals.user.id, next).length === 0) {
			return fail(400, {
				error:
					"L'e-mail est votre seule façon de vous connecter : réactivez une autre méthode d'abord.",
			});
		}
		setSetting("smtp", null);
		setSetting("magicLinkSignIn", false);
		setSetting("emailCodeSignIn", false);
		return { removed: true };
	},
};
