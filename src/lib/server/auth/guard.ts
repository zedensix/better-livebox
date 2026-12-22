import { fail } from "@sveltejs/kit";

/** The signed-in user for a form action, or the failure to return: actions never run a layout's gate. */
export const signedInUser = (locals: App.Locals) =>
	locals.user ??
	fail(401, { error: "Votre session a expiré : reconnectez-vous." });
