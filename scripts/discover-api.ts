#!/usr/bin/env bun
/**
 * Livebox API Discovery Script
 *
 * This script helps discover available Livebox API endpoints and their response structures.
 * Run it to automatically introspect services and generate TypeScript type definitions.
 *
 * Usage:
 *   bun scripts/discover-api.ts
 *   bun scripts/discover-api.ts --service NMC --method getWANStatus
 *   bun scripts/discover-api.ts --discover-all
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

// Simple logger
class Logger {
	constructor(private prefix: string) {}

	info(...args: unknown[]) {
		console.log(`[${this.prefix}]`, ...args);
	}

	error(...args: unknown[]) {
		console.error(`[${this.prefix}]`, ...args);
	}

	debug(...args: unknown[]) {
		console.debug(`[${this.prefix}]`, ...args);
	}
}

const logger = new Logger("API-Discovery");

// Standalone Livebox client
class LiveboxClient {
	private contextId: string | null = null;
	private cookies: string[] = [];
	private baseUrl: string;

	constructor(baseUrl = "http://192.168.1.1") {
		this.baseUrl = baseUrl;
	}

	private storeCookies(setCookieHeaders: string[]): void {
		for (const header of setCookieHeaders) {
			const match = header.match(/^([^=]+)=([^;]*)/);
			if (match) {
				const cookieName = match[1];
				const cookieValue = `${match[1]}=${match[2]}`;
				const existingIndex = this.cookies.findIndex((c) =>
					c.startsWith(`${cookieName}=`),
				);
				if (existingIndex >= 0) {
					this.cookies[existingIndex] = cookieValue;
				} else {
					this.cookies.push(cookieValue);
				}
			}
		}
	}

	async signin(username: string, password: string): Promise<number> {
		this.contextId = null;
		this.cookies = [];

		const response = await fetch(`${this.baseUrl}/ws`, {
			method: "POST",
			headers: {
				Accept: "*/*",
				Authorization: "X-Sah-Login",
				"Content-Type": "application/x-sah-ws-4-call+json",
			},
			body: JSON.stringify({
				service: "sah.Device.Information",
				method: "createContext",
				parameters: {
					applicationName: "so_sdkut",
					username,
					password,
				},
			}),
		});

		const setCookies = response.headers.getSetCookie?.() ?? [];
		if (setCookies.length > 0) {
			this.storeCookies(setCookies);
		}

		const data = (await response.json()) as {
			data?: { contextID?: string };
			errors?: Array<{ error: number; description: string }>;
		};

		if (data.data?.contextID) {
			this.contextId = data.data.contextID;
			return 200;
		}

		return 401;
	}

	private getAuthHeaders(): Record<string, string> {
		if (!this.contextId) {
			throw new Error("Not authenticated. Call signin() first.");
		}

		const headers: Record<string, string> = {
			Accept: "*/*",
			Authorization: `X-Sah ${this.contextId}`,
			"Content-Type": "application/x-sah-ws-4-call+json; charset=UTF-8",
			"X-Context": this.contextId,
		};

		if (this.cookies.length > 0) {
			headers.Cookie = this.cookies.join("; ");
		}

		return headers;
	}

	async call<T = unknown>({
		service,
		method = "get",
		parameters = {},
	}: {
		service: string;
		method?: string;
		parameters?: Record<string, unknown>;
	}): Promise<T> {
		const response = await fetch(`${this.baseUrl}/ws`, {
			method: "POST",
			headers: this.getAuthHeaders(),
			body: JSON.stringify({
				service: `sysbus.${service}`,
				method,
				parameters,
			}),
		});

		if (!response.ok) {
			throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
		}

		const json = (await response.json()) as {
			status?: T;
			data?: T;
			errors?: Array<{ error: number; description: string; info?: string }>;
		};

		if (json.errors && json.errors.length > 0) {
			const firstError = json.errors[0];
			if (!firstError) {
				throw new Error("Unknown Livebox API error");
			}
			throw new Error(
				`Livebox API Error: ${firstError.description} (${firstError.info})`,
			);
		}

		return (json.status ?? json.data) as T;
	}
}

// Common Livebox services to test
const KNOWN_SERVICES = [
	// Device & System Info
	{ service: "DeviceInfo", method: "get", description: "Device information" },
	{
		service: "DeviceInfo.MemoryStatus",
		method: "get",
		description: "Memory status",
	},
	{ service: "Time", method: "getTime", description: "Current time" },

	// Network Management
	{ service: "NMC", method: "get", description: "NMC configuration" },
	{
		service: "NMC",
		method: "getWANStatus",
		description: "WAN/Internet status",
	},
	{ service: "NMC", method: "getLANIP", description: "LAN IP configuration" },
	{ service: "NMC.Reboot", method: "get", description: "Reboot information" },

	// WiFi
	{ service: "NMC.Wifi", method: "get", description: "WiFi status" },
	{ service: "NMC.Guest", method: "get", description: "Guest WiFi status" },

	// Devices
	{ service: "Devices", method: "get", description: "Connected devices" },
	{ service: "Hosts", method: "getDevices", description: "Host devices" },

	// Firewall & Security
	{ service: "Firewall", method: "getOpenPorts", description: "Open ports" },
	{ service: "Firewall", method: "get", description: "Firewall configuration" },
	{
		service: "Firewall",
		method: "getPortForwarding",
		description: "Port forwarding rules",
	},

	// Diagnostics
	{
		service: "AutoDiag",
		method: "getDiagnosticsState",
		description: "Diagnostic state",
	},

	// DHCP
	{
		service: "DHCPv4.Server.Pool.default",
		method: "get",
		description: "DHCP server pool",
	},
	{
		service: "DHCPv4.Server",
		method: "get",
		description: "DHCP server config",
	},

	// Network Interfaces
	{
		service: "NeMo.Intf",
		method: "getIntfs",
		description: "Network interfaces",
	},
	{ service: "NeMo.Intf.lan", method: "get", description: "LAN interface" },
	{
		service: "NeMo.Intf.data",
		method: "get",
		description: "WAN data interface",
	},

	// VoIP (if available)
	{
		service: "VoiceService.VoiceProfile",
		method: "get",
		description: "VoIP profile",
	},

	// USB
	{ service: "USB", method: "get", description: "USB devices" },

	// NAT
	{ service: "NMC.NAT", method: "get", description: "NAT configuration" },

	// Mesh/Repeater
	{ service: "Mesh", method: "get", description: "Mesh network status" },
	{ service: "Repeater", method: "get", description: "Repeater status" },

	// HomePlugs
	{
		service: "HomePlug",
		method: "getDevices",
		description: "HomePlug devices",
	},

	// UPnP
	{ service: "UPnP.Device", method: "get", description: "UPnP devices" },

	// QoS
	{ service: "QoS", method: "get", description: "QoS configuration" },

	// DNS
	{ service: "DNS", method: "get", description: "DNS configuration" },
];

interface DiscoveryResult {
	service: string;
	method: string;
	description: string;
	success: boolean;
	data?: unknown;
	error?: string;
	typeDefinition?: string;
}

async function authenticate(client: LiveboxClient) {
	const username = process.env.LIVEBOX_USERNAME || "admin";
	const password = process.env.LIVEBOX_PASSWORD;

	if (!password) {
		logger.error("LIVEBOX_PASSWORD environment variable not set");
		logger.info("Set it with: export LIVEBOX_PASSWORD='your-password'");
		process.exit(1);
	}

	logger.info("Authenticating...");
	const status = await client.signin(username, password);

	if (status !== 200) {
		logger.error(`Authentication failed with status: ${status}`);
		process.exit(1);
	}

	logger.info("✅ Authenticated successfully");
}

function generateTypeFromObject(obj: unknown, indent = 0): string {
	if (obj === null) return "null";
	if (obj === undefined) return "undefined";

	const indentStr = "  ".repeat(indent);
	const type = typeof obj;

	if (type !== "object") {
		if (type === "string") return "string";
		if (type === "number") return "number";
		if (type === "boolean") return "boolean";
		return "unknown";
	}

	if (Array.isArray(obj)) {
		if (obj.length === 0) return "unknown[]";
		// Merge types from all array elements for better type inference
		const elementType = generateTypeFromObject(obj[0], indent);
		return `${elementType}[]`;
	}

	// Check if this looks like a dynamic dictionary (all values same type)
	const entries = Object.entries(obj as Record<string, unknown>);
	if (entries.length > 0) {
		const values = entries.map(([_, v]) => v);
		const allSameStructure = values.every((v, i, arr) => {
			if (typeof v !== "object" || v === null)
				return typeof v === typeof arr[0];
			if (Array.isArray(v)) return Array.isArray(arr[0]);
			// Check if objects have same keys
			const keys1 = Object.keys(v as Record<string, unknown>).sort();
			const keys0 = Object.keys(arr[0] as Record<string, unknown>).sort();
			return JSON.stringify(keys1) === JSON.stringify(keys0);
		});

		// If all values have the same structure and there are 3+ entries, treat as Record
		if (allSameStructure && entries.length >= 3) {
			const valueType = generateTypeFromObject(values[0], indent);
			return `Record<string, ${valueType}>`;
		}
	}

	const lines = ["{"];
	for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
		const valueType = generateTypeFromObject(value, indent + 1);
		// Handle keys with special characters
		const quotedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `"${key}"`;
		lines.push(`${indentStr}  ${quotedKey}: ${valueType};`);
	}
	lines.push(`${indentStr}}`);

	return lines.join("\n");
}

async function discoverEndpoint(
	client: LiveboxClient,
	service: string,
	method: string,
	description: string,
): Promise<DiscoveryResult> {
	try {
		logger.info(`Testing: ${service}.${method} - ${description}`);

		const data = await client.call({
			service,
			method,
		});

		const typeDefinition = generateTypeFromObject(data);

		logger.info(`✅ Success: ${service}.${method}`);

		return {
			service,
			method,
			description,
			success: true,
			data,
			typeDefinition,
		};
	} catch (error) {
		const errorMessage = error instanceof Error ? error.message : String(error);
		logger.error(`❌ Failed: ${service}.${method} - ${errorMessage}`);

		return {
			service,
			method,
			description,
			success: false,
			error: errorMessage,
		};
	}
}

async function discoverAllEndpoints(
	client: LiveboxClient,
): Promise<DiscoveryResult[]> {
	const results: DiscoveryResult[] = [];

	logger.info(`\n${"=".repeat(60)}`);
	logger.info("Starting endpoint discovery...");
	logger.info(`Testing ${KNOWN_SERVICES.length} known services`);
	logger.info(`${"=".repeat(60)}\n`);

	for (const { service, method, description } of KNOWN_SERVICES) {
		const result = await discoverEndpoint(client, service, method, description);
		results.push(result);

		// Small delay to avoid overwhelming the router
		await new Promise((resolve) => setTimeout(resolve, 100));
	}

	return results;
}

async function generateReport(results: DiscoveryResult[]): Promise<void> {
	const successCount = results.filter((r) => r.success).length;
	const failCount = results.filter((r) => !r.success).length;

	logger.info(`\n${"=".repeat(60)}`);
	logger.info("Discovery Report");
	logger.info(`${"=".repeat(60)}`);
	logger.info(`Total endpoints tested: ${results.length}`);
	logger.info(`✅ Successful: ${successCount}`);
	logger.info(`❌ Failed: ${failCount}`);
	logger.info(`${"=".repeat(60)}\n`);

	// Generate TypeScript types file
	const typeDefinitions: string[] = [
		"/**",
		" * Auto-generated Livebox API types",
		` * Generated on: ${new Date().toISOString()}`,
		" *",
		" * NOTE: Some types may need refinement:",
		" * - Boolean/primitive returns might indicate incomplete API responses",
		" * - String types could be union types (enums) - check actual values",
		" * - Some fields may have more specific types than generated",
		" */",
		"",
	];

	// Known enum mappings from the model
	const knownEnums: Record<string, string> = {
		DeviceStatus:
			'"Initializing" | "Up" | "Synchronized" | "Error" | "Disabled"',
		ProvisioningState: '"reset" | "upgrade" | "restore" | "done"',
		OfferType: '"Res" | "Pro"',
		IPTVMode: '"Dedicated" | "Internet"',
		PairingStatus: '"Idle" | "Pairing" | ""',
		WPSMode: '"Registrar" | "Enrollee"',
		CurrentState: '"NoBackhaul" | "BackhaulUp" | "CredentialsSet" | "SswSync"',
		CurrentBackhaul: '"None" | "Ethernet" | "Wifi"',
		Status: '"Disabled" | "Enabled"',
	};

	for (const result of results) {
		if (result.success && result.typeDefinition) {
			const typeName = `${result.service.replace(/\./g, "")}${result.method.charAt(0).toUpperCase()}${result.method.slice(1)}Response`;

			typeDefinitions.push("/**");
			typeDefinitions.push(` * ${result.description}`);
			typeDefinitions.push(` * Service: ${result.service}`);
			typeDefinitions.push(` * Method: ${result.method}`);

			// Add warnings for primitive types
			if (result.typeDefinition === "boolean") {
				typeDefinitions.push(
					" * @warning Returns a simple boolean - may need verification",
				);
			} else if (result.typeDefinition === "undefined") {
				typeDefinitions.push(
					" * @warning No data returned - endpoint may not be available",
				);
			} else if (result.typeDefinition === "string") {
				typeDefinitions.push(
					" * @warning Returns a simple string - may need verification",
				);
			}

			typeDefinitions.push(" */");

			// Apply known enum types if we have better definitions
			let typeDefinitionWithEnums = result.typeDefinition;
			for (const [fieldName, enumType] of Object.entries(knownEnums)) {
				typeDefinitionWithEnums = typeDefinitionWithEnums.replace(
					new RegExp(`(\\s+${fieldName}:\\s+)string;`, "g"),
					`$1${enumType};`,
				);
			}

			typeDefinitions.push(
				`export type ${typeName} = ${typeDefinitionWithEnums};`,
			);
			typeDefinitions.push("");
		}
	}

	// Save results
	const outputDir = join(process.cwd(), "scripts", "output");
	await mkdir(outputDir, { recursive: true });

	// Save full JSON results
	const jsonPath = join(outputDir, "discovery-results.json");
	await writeFile(jsonPath, JSON.stringify(results, null, 2));
	logger.info(`📄 Full results saved to: ${jsonPath}`);

	// Save TypeScript types
	const typesPath = join(outputDir, "discovered-types.ts");
	await writeFile(typesPath, typeDefinitions.join("\n"));
	logger.info(`📄 Type definitions saved to: ${typesPath}`);

	// Generate markdown report
	const mdLines = [
		"# Livebox API Discovery Report",
		"",
		`**Generated:** ${new Date().toISOString()}`,
		"",
		"## Summary",
		"",
		`- Total endpoints tested: ${results.length}`,
		`- Successful: ${successCount}`,
		`- Failed: ${failCount}`,
		"",
		"## Available Endpoints",
		"",
	];

	for (const result of results.filter((r) => r.success)) {
		mdLines.push(`### ${result.service}.${result.method}`);
		mdLines.push("");
		mdLines.push(`**Description:** ${result.description}`);
		mdLines.push("");
		mdLines.push("**Response Structure:**");
		mdLines.push("```json");
		mdLines.push(JSON.stringify(result.data, null, 2));
		mdLines.push("```");
		mdLines.push("");
		mdLines.push("**TypeScript Type:**");
		mdLines.push("```typescript");
		mdLines.push(result.typeDefinition || "unknown");
		mdLines.push("```");
		mdLines.push("");
	}

	if (failCount > 0) {
		mdLines.push("## Failed Endpoints");
		mdLines.push("");
		for (const result of results.filter((r) => !r.success)) {
			mdLines.push(`- \`${result.service}.${result.method}\`: ${result.error}`);
		}
		mdLines.push("");
	}

	const mdPath = join(outputDir, "discovery-report.md");
	await writeFile(mdPath, mdLines.join("\n"));
	logger.info(`📄 Markdown report saved to: ${mdPath}`);
}

async function main() {
	const args = process.argv.slice(2);
	const client = new LiveboxClient();

	await authenticate(client);

	// Parse command line arguments
	const serviceIndex = args.indexOf("--service");
	const methodIndex = args.indexOf("--method");
	const discoverAll = args.includes("--discover-all");

	if (serviceIndex >= 0 && methodIndex >= 0) {
		// Test specific endpoint
		const service = args[serviceIndex + 1];
		const method = args[methodIndex + 1];

		if (!service || !method) {
			logger.error("Please provide both --service and --method values");
			process.exit(1);
		}

		const result = await discoverEndpoint(
			client,
			service,
			method,
			"Custom endpoint",
		);

		if (result.success) {
			console.log("\n" + "=".repeat(60));
			console.log("Response Data:");
			console.log("=".repeat(60));
			console.log(JSON.stringify(result.data, null, 2));
			console.log("\n" + "=".repeat(60));
			console.log("TypeScript Type:");
			console.log("=".repeat(60));
			console.log(result.typeDefinition);
		}
	} else {
		// Discover all endpoints
		const results = await discoverAllEndpoints(client);
		await generateReport(results);
	}
}

main().catch((error) => {
	logger.error("Fatal error:", error);
	process.exit(1);
});
