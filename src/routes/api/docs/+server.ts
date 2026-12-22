// Pinned: a release at least two weeks old, loaded by the browser from the CDN.
const SCALAR = "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.73.1";

export const GET = () =>
	new Response(
		`<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>API · Better Livebox</title>
		<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	</head>
	<body>
		<a href="/apps" style="position: fixed; bottom: 16px; right: 16px; z-index: 100; padding: 8px 14px; border-radius: 999px; background: #e8590c; color: #fff; font: 500 14px system-ui, sans-serif; text-decoration: none">← Better Livebox</a>
		<script id="api-reference" data-url="/api/openapi.json"></script>
		<script src="${SCALAR}"></script>
	</body>
</html>`,
		{ headers: { "content-type": "text/html; charset=utf-8" } },
	);
