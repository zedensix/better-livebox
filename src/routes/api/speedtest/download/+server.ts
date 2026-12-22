import { error } from "@sveltejs/kit";

const CHUNK_SIZE = 64 * 1024;
const DEFAULT_BYTES = 10_000_000;
const MAX_BYTES = 50_000_000;

export const GET = ({ locals, url }) => {
	if (!locals.user) error(401);

	const bytes = Number(url.searchParams.get("bytes") ?? DEFAULT_BYTES);
	if (!Number.isInteger(bytes) || bytes < 1 || bytes > MAX_BYTES) {
		error(400, `bytes must be between 1 and ${MAX_BYTES}.`);
	}

	let remaining = bytes;
	const stream = new ReadableStream({
		pull(controller) {
			const chunk = new Uint8Array(Math.min(CHUNK_SIZE, remaining));
			controller.enqueue(crypto.getRandomValues(chunk));
			remaining -= chunk.length;
			if (remaining === 0) controller.close();
		},
	});

	return new Response(stream, {
		headers: {
			"Content-Type": "application/octet-stream",
			"Content-Length": String(bytes),
			"Cache-Control": "no-store",
		},
	});
};
