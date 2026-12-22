export const load = async ({ locals }) => {
	const client = locals.api;
	const diags = await client.getDiagnosticInfo();
	return {
		diag: diags,
	};
};
