import type { DiagInfo } from "#lib/server/api/types.ts";
import { TTL_SHORT } from "./base";
import { LiveboxSchedulerClient } from "./scheduler";

export abstract class LiveboxDiagnosticsClient extends LiveboxSchedulerClient {
	getDiagnosticInfo(): Promise<DiagInfo> {
		return this.cachedCall<DiagInfo>(TTL_SHORT, {
			service: "AutoDiag",
			method: "getDiagnosticsState",
		});
	}

	executeDiagnostics(testName: string) {
		return this.call({
			service: "AutoDiag",
			method: "executeDiagnostics",
			parameters: { testName },
		});
	}

	async introspectService(
		service: string,
		method = "get",
		parameters: Record<string, unknown> = {},
	): Promise<unknown> {
		const data = await this.call({ service, method, parameters });
		this.logger.info(`\n=== Service Introspection: ${service}.${method} ===`);
		this.logger.info(`Response structure:\n${JSON.stringify(data, null, 2)}`);
		this.logger.info("Type signature suggestion:");
		this.logger.info(this.generateTypeFromObject(data));
		return data;
	}

	private generateTypeFromObject(obj: unknown, indent = 0): string {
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
			const elementType = this.generateTypeFromObject(obj[0], indent);
			return `${elementType}[]`;
		}

		const lines = ["{"];
		for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
			const valueType = this.generateTypeFromObject(value, indent + 1);
			lines.push(`${indentStr}  ${key}: ${valueType};`);
		}
		lines.push(`${indentStr}}`);
		return lines.join("\n");
	}
}
