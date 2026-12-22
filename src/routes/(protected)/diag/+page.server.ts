import { runDiagnostics } from "#lib/server/diagnostics.ts";

export const load = ({ locals, depends }) => {
	depends("app:diagnostics");
	return { checks: runDiagnostics(locals.api) };
};
