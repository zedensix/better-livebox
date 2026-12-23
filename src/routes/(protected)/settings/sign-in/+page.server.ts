import { fail } from "@sveltejs/kit";
import { z } from "zod";
import * as m from "#lib/paraglide/messages.js";
import { publicOrigin } from "#lib/server/auth/auth.ts";
import { signedInUser } from "#lib/server/auth/guard.ts";
import {
	enabledMethods,
	providerSlug,
	usableMethods,
} from "#lib/server/auth/sign-in-methods.ts";
import { mailerConfigured } from "#lib/server/mailer.ts";
import { encrypt } from "#lib/server/secrets.ts";
import {
	getSetting,
	type SsoProvider,
	setSetting,
} from "#lib/server/settings.ts";
import { parseForm } from "#lib/server/validation.ts";

const methodsSchema = z.object({
	passwordSignIn: z.stringbool().default(false),
	passkeySignIn: z.stringbool().default(false),
	magicLinkSignIn: z.stringbool().default(false),
	emailCodeSignIn: z.stringbool().default(false),
});

const providerSchema = z.object({
	id: z.string().optional(),
	name: z
		.string()
		.trim()
		.min(1, { error: () => m.name_the_provider_like_pangolin_or_google() })
		.max(40),
	discoveryUrl: z.url({
		protocol: /^https?$/,
		error: () => m.enter_the_providers_discovery_url(),
	}),
	clientId: z
		.string()
		.trim()
		.min(1, { error: () => m.enter_the_client_id() })
		.max(300),
	clientSecret: z.string().max(500).optional(),
	enabled: z.stringbool().default(false),
});

const providerIdSchema = z.object({ id: z.string().min(1) });

async function checkDiscovery(url: string): Promise<string | undefined> {
	try {
		const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
		const document = (await response.json()) as {
			authorization_endpoint?: unknown;
		};
		return typeof document.authorization_endpoint === "string"
			? undefined
			: m.this_url_isnt_an_openid_discovery_document();
	} catch {
		return m.the_discovery_url_doesnt_answer_it_usually();
	}
}

export const load = ({ url }) => ({
	passwordSignIn: getSetting("passwordSignIn"),
	passkeySignIn: getSetting("passkeySignIn"),
	magicLinkSignIn: getSetting("magicLinkSignIn"),
	emailCodeSignIn: getSetting("emailCodeSignIn"),
	emailConfigured: mailerConfigured(),
	providers: getSetting("ssoProviders").map(
		({ encryptedClientSecret: _secret, ...provider }) => provider,
	),
	callbackBase: `${publicOrigin() ?? url.origin}/api/auth/callback/`,
});

export const actions = {
	methods: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const parsed = parseForm(methodsSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const email = mailerConfigured();
		if (
			(parsed.data.magicLinkSignIn || parsed.data.emailCodeSignIn) &&
			!email
		) {
			return fail(400, {
				error: m.email_links_and_codes_need_an_smtp(),
			});
		}
		const next = {
			password: parsed.data.passwordSignIn,
			passkey: parsed.data.passkeySignIn,
			magicLink: parsed.data.magicLinkSignIn,
			emailCode: parsed.data.emailCodeSignIn,
			sso: enabledMethods().sso,
		};
		if (usableMethods(user.id, next).length === 0) {
			return fail(400, {
				error: m.you_would_lock_yourself_out_add_a(),
			});
		}
		setSetting("passwordSignIn", next.password);
		setSetting("passkeySignIn", next.passkey);
		setSetting("magicLinkSignIn", next.magicLink);
		setSetting("emailCodeSignIn", next.emailCode);
		return { saved: true };
	},
	saveProvider: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const parsed = parseForm(providerSchema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const providers = getSetting("ssoProviders");
		const existing = providers.find(
			(provider) => provider.id === parsed.data.id,
		);
		if (!existing && !parsed.data.clientSecret) {
			return fail(400, {
				errors: { clientSecret: [m.enter_the_client_secret()] },
			});
		}
		const discoveryProblem = await checkDiscovery(parsed.data.discoveryUrl);
		if (discoveryProblem)
			return fail(400, { errors: { discoveryUrl: [discoveryProblem] } });
		let id = existing?.id ?? providerSlug(parsed.data.name);
		while (!existing && providers.some((provider) => provider.id === id))
			id = `${id}-2`;
		const saved: SsoProvider = {
			id,
			name: parsed.data.name,
			discoveryUrl: parsed.data.discoveryUrl,
			clientId: parsed.data.clientId,
			encryptedClientSecret: parsed.data.clientSecret
				? encrypt(parsed.data.clientSecret)
				: (existing?.encryptedClientSecret ?? ""),
			enabled: parsed.data.enabled,
		};
		setSetting(
			"ssoProviders",
			existing
				? providers.map((provider) => (provider.id === id ? saved : provider))
				: [...providers, saved],
		);
		return { saved: { id, name: saved.name } };
	},
	toggleProvider: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const parsed = parseForm(providerIdSchema, await request.formData());
		if (!parsed.success) return fail(400, { error: m.choose_a_provider() });
		const providers = getSetting("ssoProviders").map((provider) =>
			provider.id === parsed.data.id
				? { ...provider, enabled: !provider.enabled }
				: provider,
		);
		const next = {
			...enabledMethods(),
			sso: providers
				.filter((provider) => provider.enabled)
				.map(({ id, name }) => ({ id, name })),
		};
		if (usableMethods(user.id, next).length === 0) {
			return fail(400, {
				error: m.last_sign_in_method(),
			});
		}
		setSetting("ssoProviders", providers);
		return { toggled: true };
	},
	deleteProvider: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		const parsed = parseForm(providerIdSchema, await request.formData());
		if (!parsed.success) return fail(400, { error: m.choose_a_provider() });
		const remaining = getSetting("ssoProviders").filter(
			(provider) => provider.id !== parsed.data.id,
		);
		const next = {
			...enabledMethods(),
			sso: remaining
				.filter((provider) => provider.enabled)
				.map(({ id, name }) => ({ id, name })),
		};
		if (usableMethods(user.id, next).length === 0) {
			return fail(400, {
				error: m.last_sign_in_method(),
			});
		}
		setSetting("ssoProviders", remaining);
		return { deleted: true };
	},
};
