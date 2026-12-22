import { z } from "zod";
import { Logger } from "#lib/logger.ts";
import type { Grant } from "#lib/server/oauth/store.ts";
import { type Operation, operations } from "#lib/server/operations.ts";
import { serviceClient } from "#lib/server/service-client.ts";

const logger = new Logger("MCP");

const PROTOCOL_VERSIONS = [
	"2025-11-25",
	"2025-06-18",
	"2025-03-26",
	"2024-11-05",
];

const INSTRUCTIONS =
	"Better Livebox reads and changes an Orange Livebox router on the user's home network: connected devices, Wi-Fi, the internet connection, port forwarding, UPnP and DMZ, the DHCP server and the firewall. When something doesn't work, start with run_diagnostics. Changes apply to the live router at once; restarting it, turning the Wi-Fi off, changing its name or password, blocking a device, changing the DHCP range or setting a DMZ host can cut or expose devices, so confirm those with the user first.";

const record = (value: unknown): Record<string, unknown> =>
	value && typeof value === "object" && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};

const failure = (id: unknown, code: number, message: string) => ({
	jsonrpc: "2.0",
	id: id ?? null,
	error: { code, message },
});

const describe = (operation: Operation) => ({
	name: operation.name,
	title: operation.summary,
	description: operation.description,
	inputSchema: z.toJSONSchema(operation.input, { io: "input" }),
	annotations: {
		readOnlyHint: operation.scope === "livebox:read",
		destructiveHint: Boolean(operation.destructive),
		openWorldHint: false,
	},
});

const text = (value: string, isError = false) => ({
	content: [{ type: "text", text: value }],
	...(isError ? { isError: true } : {}),
});

async function callTool(params: Record<string, unknown>, tools: Operation[]) {
	const operation = tools.find((tool) => tool.name === params.name);
	if (!operation) return null;
	const parsed = operation.input.safeParse(record(params.arguments));
	if (!parsed.success) {
		return text(z.prettifyError(parsed.error), true);
	}
	try {
		const result = await operation.run(
			await serviceClient(),
			parsed.data as never,
		);
		return text(JSON.stringify(result ?? { success: true }, null, 2));
	} catch (error) {
		logger.error(`${operation.name} failed`, error);
		return text(error instanceof Error ? error.message : String(error), true);
	}
}

async function answerOne(raw: unknown, tools: Operation[]) {
	const request = record(raw);
	const id = request.id;
	if (request.jsonrpc !== "2.0" || typeof request.method !== "string") {
		return id === undefined ? null : failure(id, -32_600, "Invalid request");
	}
	if (id === undefined) return null;
	const params = record(request.params);
	switch (request.method) {
		case "initialize": {
			const asked = String(params.protocolVersion ?? "");
			return {
				jsonrpc: "2.0",
				id,
				result: {
					protocolVersion: PROTOCOL_VERSIONS.includes(asked)
						? asked
						: PROTOCOL_VERSIONS[0],
					capabilities: { tools: { listChanged: false } },
					serverInfo: {
						name: "better-livebox",
						title: "Better Livebox",
						version: "1.0.0",
					},
					instructions: INSTRUCTIONS,
				},
			};
		}
		case "ping":
			return { jsonrpc: "2.0", id, result: {} };
		case "tools/list":
			return { jsonrpc: "2.0", id, result: { tools: tools.map(describe) } };
		case "tools/call": {
			const result = await callTool(params, tools);
			return result
				? { jsonrpc: "2.0", id, result }
				: failure(id, -32_602, `Unknown tool: ${String(params.name)}`);
		}
		default:
			return failure(id, -32_601, `Method not found: ${request.method}`);
	}
}

export async function answerMcp(
	request: Request,
	grant: Grant,
): Promise<Response> {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return Response.json(failure(null, -32_700, "Parse error"), {
			status: 400,
		});
	}
	const tools = operations.filter((operation) =>
		grant.scopes.includes(operation.scope),
	);
	const answers = (
		await Promise.all(
			(Array.isArray(body) ? body : [body]).map((message) =>
				answerOne(message, tools),
			),
		)
	).filter((answer) => answer !== null);
	if (answers.length === 0) return new Response(null, { status: 202 });
	return Response.json(Array.isArray(body) ? answers : answers[0]);
}
