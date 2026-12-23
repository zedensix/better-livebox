import { fail } from "@sveltejs/kit";
import * as m from "#lib/paraglide/messages.js";

/** The signed-in user for a form action, or the failure to return: actions never run a layout's gate. */
export const signedInUser = (locals: App.Locals) =>
	locals.user ??
	fail(401, { error: m.your_session_has_expired_sign_in_again() });
