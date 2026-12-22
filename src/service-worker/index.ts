import { version } from "$app/env";
import { assets, immutable } from "$app/manifest";
import { self as sw } from "$app/service-worker";

// Makes the app installable and its shell instant: the build and static files are
// precached per release. Pages and API calls always go to the network, since every
// screen shows the router's live state.

const CACHE = `better-livebox-${version}`;
const ASSETS = [...immutable, ...assets]
	.map((entry) => `/${entry.path}`.replace(/^\/+/, "/"))
	.filter((path) => !path.split("/").some((part) => part.startsWith(".")));
const ASSET_SET = new Set(ASSETS);

sw.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(ASSETS))
			.then(() => sw.skipWaiting()),
	);
});

sw.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key.startsWith("better-livebox-") && key !== CACHE)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => sw.clients.claim()),
	);
});

sw.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	if (
		event.request.method !== "GET" ||
		url.origin !== sw.location.origin ||
		!ASSET_SET.has(url.pathname)
	) {
		return;
	}
	event.respondWith(
		caches
			.match(event.request)
			.then((cached) => cached ?? fetch(event.request)),
	);
});
