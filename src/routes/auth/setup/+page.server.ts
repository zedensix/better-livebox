import { fail, redirect } from "@sveltejs/kit";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { z } from "zod";
import * as m from "#lib/paraglide/messages.js";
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
const alreadySetUp = () => m.this_server_already_has_an_account_sign();

const codeSchema = z.object({
	code: z
		.string()
		.trim()
		.regex(/^\d{3}[- ]?\d{3}$/, { error: () => m.enter_the_6_digit_code() })
		.transform((code) => code.replace(/[- ]/, "")),
});

const accountSchema = z
	.object({
		email: z
			.string()
			.trim()
			.toLowerCase()
			.pipe(z.email({ error: () => m.enter_a_valid_email() })),
		name: z
			.string()
			.trim()
			.min(1, { error: () => m.enter_your_name() })
			.max(80),
		password: z.string(),
		confirmPassword: z.string(),
		liveboxUrl: z
			.url({
				protocol: /^https?$/,
				error: () => m.enter_the_liveboxs_address(),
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
				message: m.the_passwords_dont_match(),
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
		if (!setupNeeded()) return fail(400, { error: alreadySetUp() });
		try {
			issueSetupCode();
			return { sent: true };
		} catch (error) {
			return fail(400, { error: (error as Error).message });
		}
	},
	verify: async ({ cookies, getClientAddress, request, url }) => {
		if (!setupNeeded()) return fail(400, { error: alreadySetUp() });
		const parsed = parseForm(codeSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const client = getClientAddress();
		if (codeAttempts.blocked(client)) {
			return fail(429, { error: m.too_many_tries_wait_an_hour() });
		}
		codeAttempts.hit(client);
		if (!verifySetupCode(parsed.data.code)) {
			return fail(400, {
				errors: {
					code: [m.setup_code_wrong()],
				},
			});
		}
		grantSetupTicket(cookies, url);
		return { verified: true };
	},
	create: async ({ cookies, request }) => {
		if (!setupNeeded()) return fail(400, { error: alreadySetUp() });
		if (!hasSetupTicket(cookies))
			return fail(400, { error: m.enter_the_code_first() });
		const parsed = parseForm(accountSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const { email, name, password, liveboxUrl, liveboxPassword } = parsed.data;

		if (!liveboxPinnedByEnvironment()) {
			if (!liveboxPassword) {
				return fail(400, {
					errors: {
						liveboxPassword: [m.enter_the_liveboxs_password()],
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
					error: error.body?.message ?? m.couldnt_create_the_account(),
				});
			}
			throw error;
		}
		clearSetupTicket(cookies);
		throw redirect(303, "/");
	},
};
