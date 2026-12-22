import { error } from "@sveltejs/kit";

export const POST = async ({ locals, request }) => {
	if (!locals.user) error(401);

	await request.body?.pipeTo(new WritableStream());

	return new Response(null, { headers: { "Cache-Control": "no-store" } });
};
