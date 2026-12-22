import { runOperation } from "#lib/server/form-action.ts";

export const load = async ({ locals, params }) => {
	const [device, staticLeases, rules] = await Promise.all([
		locals.api.getDevice(params.id),
		locals.api.getStaticLeases(),
		locals.api.getPortForwarding(),
	]);
	const mac = params.id.toUpperCase();
	return {
		device,
		reservedIp:
			staticLeases.find((lease) => lease.MACAddress.toUpperCase() === mac)
				?.IPAddress ?? null,
		rules: Object.values(rules).filter(
			(rule) =>
				device.IPAddress && rule.DestinationIPAddress === device.IPAddress,
		),
	};
};

export const actions = {
	updateDevice: ({ locals, request, params }) =>
		runOperation(locals, "update_device", request, {
			values: { mac: params.id },
		}),
	reserveIp: ({ locals, request, params }) =>
		runOperation(locals, "add_static_lease", request, {
			values: { mac: params.id.toUpperCase() },
		}),
	releaseIp: ({ locals, request, params }) =>
		runOperation(locals, "delete_static_lease", request, {
			values: { mac: params.id.toUpperCase() },
		}),
	openPort: async ({ locals, request, params }) => {
		// locals.api only exists for a signed-in user; runOperation refuses anyone else.
		const device = locals.api ? await locals.api.getDevice(params.id) : null;
		return runOperation(locals, "add_port_forwarding", request, {
			booleans: ["enabled"],
			values: { destinationIPAddress: device?.IPAddress },
		});
	},
};
