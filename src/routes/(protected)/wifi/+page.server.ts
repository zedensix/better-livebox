export const load = async ({ locals, depends }) => {
	depends("api:data");

	const client = locals.api;

	const lanConfig = await client.getLANConfig();
	const wifiStatus = await client.getWifiStatus();

	return {
		lanConfig,
		wifiStatus,
	};
};
