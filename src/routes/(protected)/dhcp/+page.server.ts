import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals }) => {
	const [lan, staticLeases, devices] = await Promise.all([
		locals.api.getLANConfig(),
		locals.api.getStaticLeases(),
		locals.api.listDevices(),
	]);
	return {
		lan,
		staticLeases,
		devices: devices.flatMap((device) =>
			device.PhysAddress
				? [
						{
							name: device.Name,
							mac: device.PhysAddress.toUpperCase(),
							ip: device.IPAddress,
						},
					]
				: [],
		),
	};
};

export const actions = {
	save: ({ locals, request }) =>
		runOperation(locals, "set_dhcp", request, { booleans: ["enabled"] }),
	add: ({ locals, request }) =>
		runOperation(locals, "add_static_lease", request),
	delete: ({ locals, request }) =>
		runOperation(locals, "delete_static_lease", request),
};
