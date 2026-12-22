import { redirect } from "@sveltejs/kit";
import { setupNeeded } from "#lib/server/auth/setup.ts";

export const load = async ({ locals, route, url }) => {
	if (!locals.user) {
		if (setupNeeded()) throw redirect(303, "/auth/setup");
		const back = url.pathname + url.search;
		throw redirect(
			303,
			back === "/"
				? "/auth/sign-in"
				: `/auth/sign-in?redirectTo=${encodeURIComponent(back)}`,
		);
	}
	if (!locals.api && !route.id?.startsWith("/(protected)/settings")) {
		throw redirect(303, "/settings/livebox?unreachable=1");
	}
	return {
		// Null when the Livebox can't be reached, so the settings pages still render to fix that.
		deviceInfo: locals.api
			? await locals.api.getDeviceInfo().catch(() => null)
			: null,
	};
};
