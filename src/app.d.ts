// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { LiveboxClient } from "#lib/server/api/index.ts";
import type { Session } from "#lib/server/auth/auth.ts";

declare global {
	namespace App {
		interface Locals {
			api: LiveboxClient;
			user: Session["user"] | null;
			session: Session["session"] | null;
		}
	}
}
