import { Logger } from "#lib/logger.ts";
import { API_PATH } from "#lib/oauth.ts";
import { bearerGrant, unauthorized } from "#lib/server/oauth/bearer.ts";
import { matchOperation, OperationError } from "#lib/server/operations.ts";
import { serviceClient } from "#lib/server/service-client.ts";

const logger = new Logger("API");

const problem = (status: number, error: string, details?: unknown) =>
	Response.json({ error, details }, { status });

// Every method lands here; the operation registry decides what exists.
export const fallback = async ({ request, params, url }) => {
	const grant = bearerGrant(request);
	if (!grant) return unauthorized(url.origin, API_PATH);

	const found = matchOperation(request.method, `/${params.path}`);
	if (!found) return problem(404, `No ${request.method} /${params.path}.`);
	const { operation } = found;
	if (!grant.scopes.includes(operation.scope)) {
		return problem(403, `This token lacks the ${operation.scope} scope.`);
	}

	let body: Record<string, unknown> = {};
	if (request.method !== "GET" && request.method !== "DELETE") {
		try {
			body = (await request.json()) ?? {};
		} catch {
			return problem(400, "Expected a JSON body.");
		}
	}
	const parsed = operation.input.safeParse({
		...Object.fromEntries(url.searchParams),
		...body,
		...found.params,
	});
	if (!parsed.success) {
		return problem(400, "Invalid input.", parsed.error.issues);
	}

	try {
		const client = await serviceClient();
		const result = await operation.run(client, parsed.data as never);
		logger.info(`${grant.clientName} ran ${operation.name}`);
		return Response.json(result ?? { success: true });
	} catch (error) {
		if (error instanceof OperationError)
			return problem(error.status, error.message);
		logger.error(`${operation.name} failed`, error);
		return problem(
			502,
			error instanceof Error ? error.message : "The Livebox call failed.",
		);
	}
};
