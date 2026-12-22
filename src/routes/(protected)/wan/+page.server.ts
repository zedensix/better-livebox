export const load = async ({ locals }) => {
	const [wan, device] = await Promise.all([
		locals.api.getWanDetails(),
		locals.api.getDeviceInfo(),
	]);
	return { wan, device };
};
