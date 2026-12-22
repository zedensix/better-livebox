import { runOperation } from "#lib/server/form-action.ts";

export const load = ({ locals, depends }) => {
	depends("api:data");
	// Not awaited: the page renders at once and shows skeletons while the Livebox answers.
	return { devices: locals.api.listDevices() };
};

export const actions = {
	categorize: ({ locals, request }) =>
		runOperation(locals, "categorize_devices", request),
};
