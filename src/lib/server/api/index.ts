import type { LiveboxClientOptions } from "#lib/server/api/types.ts";
import { LiveboxDiagnosticsClient } from "./diagnostics";

export class LiveboxClient extends LiveboxDiagnosticsClient {}

export function createLiveboxClient(
	options?: LiveboxClientOptions,
): LiveboxClient {
	return new LiveboxClient(options);
}
