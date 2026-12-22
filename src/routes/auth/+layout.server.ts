import { redirect } from "@sveltejs/kit";
import { safeRedirectTarget } from "#lib/server/auth/redirect.ts";
import { setupNeeded } from "#lib/server/auth/setup.ts";

export const load = ({ locals, route, url }) => {
	const onSetup = route.id === "/auth/setup";
	if (setupNeeded() && !onSetup) throw redirect(303, "/auth/setup");
	if (!setupNeeded() && onSetup) throw redirect(303, "/auth/sign-in");
	if (locals.user && route.id !== "/auth/sign-out") {
		throw redirect(303, safeRedirectTarget(url));
	}
};
