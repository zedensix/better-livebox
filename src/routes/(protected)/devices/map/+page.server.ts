export const load = async ({ locals }) => {
	const client = locals.api;

	const devices = await client.listDevices();

	// Filter to only active WiFi devices with signal strength
	const wifiDevices = devices.filter(
		(d) => d.Active && d.OperatingFrequencyBand && d.SignalStrength,
	);

	return {
		wifiDevices,
	};
};
