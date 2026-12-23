import { fail } from "@sveltejs/kit";
import * as m from "#lib/paraglide/messages.js";
import { OperationError, operations } from "#lib/server/operations.ts";

// Runs a registry operation from a form post, so the pages validate and act exactly like the API.
// Boolean fields come in as "true" (a checked switch) or absent.
export async function runOperation(
	locals: App.Locals,
	name: string,
	request: Request,
	{
		booleans = [],
		values: extra = {},
	}: { booleans?: string[]; values?: Record<string, unknown> } = {},
) {
	if (!locals.user) {
		return fail(401, { error: m.your_session_has_expired_sign_in_again() });
	}
	if (!locals.api) {
		return fail(502, { error: m.the_livebox_doesnt_answer() });
	}
	const operation = operations.find((candidate) => candidate.name === name);
	if (!operation) throw new Error(`Unknown operation ${name}`);
	const form = await request.formData();
	const values: Record<string, unknown> = {};
	for (const [key, value] of form) {
		if (typeof value === "string" && value !== "") values[key] = value;
	}
	for (const key of booleans) values[key] = form.get(key) === "true";
	Object.assign(values, extra);
	const parsed = operation.input.safeParse(values);
	if (!parsed.success) {
		const errors: Record<string, string[]> = {};
		for (const issue of parsed.error.issues) {
			const key = String(issue.path[0] ?? "form");
			errors[key] = [...(errors[key] ?? []), issue.message];
		}
		return fail(400, { errors });
	}
	try {
		return { result: await operation.run(locals.api, parsed.data as never) };
	} catch (error) {
		return fail(error instanceof OperationError ? error.status : 502, {
			error: error instanceof Error ? error.message : m.the_livebox_refused(),
		});
	}
}
