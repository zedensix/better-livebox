import { fail, redirect } from "@sveltejs/kit";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { brokenPasswordRules } from "#lib/password.ts";
import { getAuth } from "#lib/server/auth/auth.ts";
import {
	clearSetupTicket,
	grantSetupTicket,
	hasSetupTicket,
	issueSetupCode,
	setupNeeded,
	verifySetupCode,
} from "#lib/server/auth/setup.ts";
import { getDb } from "#lib/server/db/database.ts";
import { user } from "#lib/server/db/schema.ts";
import {
	DEFAULT_LIVEBOX_URL,
	liveboxPinnedByEnvironment,
	saveLiveboxCredentials,
} from "#lib/server/livebox-credentials.ts";
import { RateLimiter } from "#lib/server/rate-limit.ts";
import {
	forgetServiceSession,
	tryLiveboxSignIn,
} from "#lib/server/service-client.ts";
import { parseForm } from "#lib/server/validation.ts";

const codeAttempts = new RateLimiter(10, 60 * 60_000);
const alreadySetUp = "Ce serveur a déjà un compte. Connectez-vous.";

const codeSchema = z.object({
	code: z
		.string()
		.trim()
		.regex(/^\d{3}[- ]?\d{3}$/, "Saisissez le code à 6 chiffres.")
		.transform((code) => code.replace(/[- ]/, "")),
});

const accountSchema = z
	.object({
		email: z
			.string()
			.trim()
			.toLowerCase()
			.pipe(z.email("Saisissez un e-mail valide.")),
		name: z.string().trim().min(1, "Saisissez votre nom.").max(80),
		password: z.string(),
		confirmPassword: z.string(),
		liveboxUrl: z
			.url({
				protocol: /^https?$/,
				error: "Saisissez l'adresse de la Livebox.",
			})
			.optional(),
		liveboxPassword: z.string().optional(),
	})
	.superRefine((value, context) => {
		for (const message of brokenPasswordRules(value.password, value.email)) {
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

export const load = ({ cookies }) => ({
	step: hasSetupTicket(cookies) ? ("account" as const) : ("code" as const),
	liveboxPinned: liveboxPinnedByEnvironment(),
	defaultLiveboxUrl: DEFAULT_LIVEBOX_URL,
});

export const actions = {
	newCode: () => {
		if (!setupNeeded()) return fail(400, { error: alreadySetUp });
		try {
			issueSetupCode();
			return { sent: true };
		} catch (error) {
			return fail(400, { error: (error as Error).message });
		}
	},
	verify: async ({ cookies, getClientAddress, request, url }) => {
		if (!setupNeeded()) return fail(400, { error: alreadySetUp });
		const parsed = parseForm(codeSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const client = getClientAddress();
		if (codeAttempts.blocked(client)) {
			return fail(429, { error: "Trop d'essais. Attendez une heure." });
		}
		codeAttempts.hit(client);
		if (!verifySetupCode(parsed.data.code)) {
			return fail(400, {
				errors: {
					code: ["Ce code est faux ou a expiré. Affichez-en un nouveau."],
				},
			});
		}
		grantSetupTicket(cookies, url);
		return { verified: true };
	},
	create: async ({ cookies, request }) => {
		if (!setupNeeded()) return fail(400, { error: alreadySetUp });
		if (!hasSetupTicket(cookies))
			return fail(400, { error: "Saisissez d'abord le code." });
		const parsed = parseForm(accountSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const { email, name, password, liveboxUrl, liveboxPassword } = parsed.data;

		if (!liveboxPinnedByEnvironment()) {
			if (!liveboxPassword) {
				return fail(400, {
					errors: {
						liveboxPassword: ["Saisissez le mot de passe de la Livebox."],
					},
				});
			}
			const url = liveboxUrl ?? DEFAULT_LIVEBOX_URL;
			const problem = await tryLiveboxSignIn(url, liveboxPassword);
			if (problem) return fail(400, { errors: { liveboxPassword: [problem] } });
			saveLiveboxCredentials(url, liveboxPassword);
			forgetServiceSession();
		}

		try {
			const result = await getAuth().api.signUpEmail({
				body: { email, name, password },
				headers: request.headers,
			});
			getDb()
				.update(user)
				.set({ emailVerified: true })
				.where(eq(user.id, result.user.id))
				.run();
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, {
					error: error.body?.message ?? "Impossible de créer le compte.",
				});
			}
			throw error;
		}
		clearSetupTicket(cookies);
		throw redirect(303, "/");
	},
};
