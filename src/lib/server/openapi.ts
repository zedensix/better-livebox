import { z } from "zod";
import {
	API_PATH,
	AUTHORIZE_PATH,
	type SCOPES,
	TOKEN_PATH,
} from "#lib/oauth.ts";
import { operations, pathParams } from "#lib/server/operations.ts";

const SCOPE_DESCRIPTIONS = {
	"livebox:read": "Read the router's state and settings",
	"livebox:write": "Change the router's settings",
} satisfies Record<(typeof SCOPES)[number], string>;

// Relative URLs resolve against the spec's own address, which stays right on a plain-HTTP
// LAN install where adapter-bun would report an https origin.
export function openApiSpec() {
	const paths: Record<string, Record<string, unknown>> = {};
	for (const operation of operations) {
		const schema = z.toJSONSchema(operation.input, { io: "input" }) as {
			properties?: Record<string, unknown>;
			required?: string[];
		};
		const properties = schema.properties ?? {};
		const required = schema.required ?? [];
		const inPath = pathParams(operation.path);
		const hasBody = operation.method !== "GET" && operation.method !== "DELETE";
		const parameters = Object.entries(properties)
			.filter(([name]) => inPath.includes(name) || !hasBody)
			.map(([name, property]) => ({
				name,
				in: inPath.includes(name) ? "path" : "query",
				required: inPath.includes(name) || required.includes(name),
				schema: property,
			}));
		const bodyProperties = Object.fromEntries(
			Object.entries(properties).filter(([name]) => !inPath.includes(name)),
		);
		paths[operation.path] ??= {};
		paths[operation.path][operation.method.toLowerCase()] = {
			operationId: operation.name,
			summary: operation.summary,
			description: operation.description,
			security: [{ oauth2: [operation.scope] }],
			...(parameters.length ? { parameters } : {}),
			...(hasBody && Object.keys(bodyProperties).length
				? {
						requestBody: {
							required: true,
							content: {
								"application/json": {
									schema: {
										type: "object",
										properties: bodyProperties,
										required: required.filter((name) => !inPath.includes(name)),
										additionalProperties: false,
									},
								},
							},
						},
					}
				: {}),
			responses: {
				"200": {
					description: "The Livebox's answer, as JSON.",
					content: { "application/json": { schema: {} } },
				},
				"400": { $ref: "#/components/responses/Problem" },
				"401": { $ref: "#/components/responses/Problem" },
				"403": { $ref: "#/components/responses/Problem" },
				"404": { $ref: "#/components/responses/Problem" },
				"502": { $ref: "#/components/responses/Problem" },
			},
		};
	}
	return {
		openapi: "3.1.0",
		info: {
			title: "Better Livebox API",
			version: "1.0.0",
			description:
				"Read and change an Orange Livebox. Authenticate with OAuth 2: create an application in Better Livebox (Applications page) and use the client_credentials grant, sending the client id and secret with HTTP Basic or in the form body. Access tokens last one hour.",
		},
		servers: [{ url: API_PATH }],
		paths,
		components: {
			securitySchemes: {
				oauth2: {
					type: "oauth2",
					flows: {
						clientCredentials: {
							tokenUrl: TOKEN_PATH,
							scopes: SCOPE_DESCRIPTIONS,
						},
						authorizationCode: {
							authorizationUrl: AUTHORIZE_PATH,
							tokenUrl: TOKEN_PATH,
							refreshUrl: TOKEN_PATH,
							scopes: SCOPE_DESCRIPTIONS,
						},
					},
				},
			},
			responses: {
				Problem: {
					description: "What went wrong.",
					content: {
						"application/json": {
							schema: {
								type: "object",
								properties: { error: { type: "string" }, details: {} },
								required: ["error"],
							},
						},
					},
				},
			},
		},
	};
}
