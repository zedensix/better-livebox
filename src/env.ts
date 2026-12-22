import { defineEnvVars } from "@sveltejs/kit/env";

export const variables = defineEnvVars({
	AUTH_SECRET: {
		description:
			"Signs sessions and encrypts stored secrets; at least 32 characters.",
		schema: (input) => input,
	},
	ORIGIN: {
		description:
			"The public URL, like https://livebox.example.com. Needed on plain HTTP, where the server would assume https.",
		schema: (input) => input,
	},
	ADMIN_PASSWORD: {
		description:
			"Livebox admin password; overrides the one entered during setup.",
		schema: (input) => input,
	},
	LIVEBOX_URL: {
		description: "Livebox address; overrides the one entered during setup.",
		schema: (input) => input,
	},
	DATA_PATH: { schema: (input) => input ?? "data/better-livebox.sqlite" },
});
