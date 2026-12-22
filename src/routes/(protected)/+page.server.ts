export const load = async ({ parent, locals, depends }) => {
	const { deviceInfo } = await parent();

	depends("api:data");

	const client = locals.api;

	const devices = await client.listDevices();
	const wifiStatus = await client.getWifiStatus();
	const memoryStatus = await client.getMemoryStatus();
	const lanConfig = await client.getLANConfig();

	const activeDevices = devices.filter((device) => device.Active);

	return {
		deviceInfo,
		activeDevices,
		devices,
		wifiStatus,
		memoryStatus,
		lanConfig,
	};
};
