import { fail } from "@sveltejs/kit";
import { z } from "zod";
import { signedInUser } from "#lib/server/auth/guard.ts";
import { runOperation } from "#lib/server/form-action.ts";
import {
	DEFAULT_LIVEBOX_URL,
	liveboxPinnedByEnvironment,
	saveLiveboxCredentials,
} from "#lib/server/livebox-credentials.ts";
import {
	forgetServiceSession,
	tryLiveboxSignIn,
} from "#lib/server/service-client.ts";
import { getSetting } from "#lib/server/settings.ts";
import { parseForm } from "#lib/server/validation.ts";

const schema = z.object({
	url: z.url({
		protocol: /^https?$/,
		error: "Saisissez l'adresse de la Livebox.",
	}),
	password: z.string().min(1, "Saisissez le mot de passe de la Livebox."),
});

export const load = ({ locals, url }) => ({
	reachable: Boolean(locals.api),
	url: getSetting("livebox")?.url ?? DEFAULT_LIVEBOX_URL,
	pinned: liveboxPinnedByEnvironment(),
	unreachable: url.searchParams.has("unreachable"),
});

export const actions = {
	reboot: ({ locals, request }) => runOperation(locals, "reboot", request),
	save: async ({ locals, request }) => {
		const user = signedInUser(locals);
		if (!("id" in user)) return user;
		if (liveboxPinnedByEnvironment()) {
			return fail(400, {
				error:
					"LIVEBOX_URL ou ADMIN_PASSWORD fixent ces réglages sur ce serveur.",
			});
		}
		const parsed = parseForm(schema, await request.formData());
		if (!parsed.success) return fail(400, { errors: parsed.errors });
		const problem = await tryLiveboxSignIn(
			parsed.data.url,
			parsed.data.password,
		);
		if (problem) return fail(400, { errors: { password: [problem] } });
		saveLiveboxCredentials(parsed.data.url, parsed.data.password);
		forgetServiceSession();
		return { saved: true };
	},
};
