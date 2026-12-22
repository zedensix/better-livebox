import type { z } from "zod";

export type FieldErrors = Record<string, string[]>;

/** Validates a submitted form against `schema`, returning the data or the messages per field. */
export function parseForm<Schema extends z.ZodType>(
	schema: Schema,
	formData: FormData,
):
	| { success: true; data: z.infer<Schema> }
	| { success: false; errors: FieldErrors } {
	const values = Object.fromEntries(
		[...formData].filter(([, value]) => value !== ""),
	);
	const result = schema.safeParse(values);
	if (result.success) return { success: true, data: result.data };
	const errors: FieldErrors = {};
	for (const issue of result.error.issues) {
		const field = String(issue.path[0] ?? "form");
		errors[field] = [...(errors[field] ?? []), issue.message];
	}
	return { success: false, errors };
}
