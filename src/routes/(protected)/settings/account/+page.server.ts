import { fail } from "@sveltejs/kit";
import { APIError } from "better-auth/api";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { brokenPasswordRules } from "#lib/password.ts";
import { getAuth } from "#lib/server/auth/auth.ts";
import {
	enabledMethods,
	usableMethods,
} from "#lib/server/auth/sign-in-methods.ts";
import { getDb } from "#lib/server/db/database.ts";
import { passkey } from "#lib/server/db/schema.ts";
import { parseForm } from "#lib/server/validation.ts";

const passkeyIdSchema = z.object({ id: z.string().min(1) });

export const load = async ({ request }) => {
	const passkeys = await getAuth().api.listPasskeys({
		headers: request.headers,
	});
	return {
		passkeys: passkeys.map((passkey) => ({
			id: passkey.id,
			name: passkey.name ?? "Passkey",
			createdAt: passkey.createdAt
				? new Date(passkey.createdAt).getTime()
				: null,
		})),
	};
};

export const actions = {
	changePassword: async ({ locals, request }) => {
		if (!locals.user) return fail(401, { error: "Reconnectez-vous." });
		const email = locals.user.email;
		const schema = z
			.object({
				currentPassword: z
					.string()
					.min(1, "Saisissez votre mot de passe actuel."),
				password: z.string(),
				confirmPassword: z.string(),
			})
			.superRefine((value, context) => {
				for (const message of brokenPasswordRules(value.password, email)) {
					context.addIssue({ code: "custom", path: ["password"], message });
				}
				if (value.password !== value.confirmPassword) {
					context.addIssue({
						code: "custom",
						path: ["confirmPassword"],
						message: "Les mots de passe ne correspondent pas.",
					});
				}
			});
		const parsed = parseForm(schema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		try {
			await getAuth().api.changePassword({
				body: {
					currentPassword: parsed.data.currentPassword,
					newPassword: parsed.data.password,
					revokeOtherSessions: true,
				},
				headers: request.headers,
			});
		} catch (error) {
			if (!(error instanceof APIError)) throw error;
			return fail(400, {
				errors: { currentPassword: ["Mot de passe actuel incorrect."] },
			});
		}
		return { changed: true };
	},
	deletePasskey: async ({ locals, request }) => {
		if (!locals.user) return fail(401, { error: "Reconnectez-vous." });
		const parsed = parseForm(passkeyIdSchema, await request.formData());
		if (!parsed.success) return fail(400, { error: "Choisissez une passkey." });
		const others = getDb()
			.select({ count: count() })
			.from(passkey)
			.where(
				and(eq(passkey.userId, locals.user.id), ne(passkey.id, parsed.data.id)),
			)
			.get();
		const usable = usableMethods(locals.user.id, enabledMethods()).filter(
			(method) => method !== "passkey" || (others?.count ?? 0) > 0,
		);
		if (usable.length === 0) {
			return fail(400, {
				error:
					"C'est votre seule façon de vous connecter : gardez-la ou réactivez le mot de passe.",
			});
		}
		await getAuth().api.deletePasskey({
			body: { id: parsed.data.id },
			headers: request.headers,
		});
		return { deleted: true };
	},
};
