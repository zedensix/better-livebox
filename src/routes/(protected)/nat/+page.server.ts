import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals }) => {
	const [rules, dmz, devices] = await Promise.all([
		locals.api.getPortForwarding(),
		locals.api.getDMZ(),
		locals.api.listDevices(),
	]);
	return {
		rules: Object.values(rules),
		dmz: Object.values(dmz)[0] ?? null,
		devices: devices
			.filter((device) => device.IPAddress)
			.map((device) => ({ name: device.Name, ip: device.IPAddress })),
	};
};

export const actions = {
	add: ({ locals, request }) =>
		runOperation(locals, "add_port_forwarding", request, {
			booleans: ["enabled"],
		}),
	delete: ({ locals, request }) =>
		runOperation(locals, "delete_port_forwarding", request),
	setDmz: ({ locals, request }) => runOperation(locals, "set_dmz", request),
	deleteDmz: ({ locals, request }) =>
		runOperation(locals, "delete_dmz", request),
};
