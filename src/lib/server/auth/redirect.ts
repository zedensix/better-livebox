/** Where to go after signing in: `redirectTo` when it's a path on this site (anything else would be an open redirect), home otherwise. */
export function safeRedirectTarget(url: URL): string {
	const target = url.searchParams.get("redirectTo");
	const local = "http://local.invalid";
	const parsed = target?.startsWith("/") ? new URL(target, local) : undefined;
	return parsed?.origin === local
		? `${parsed.pathname}${parsed.search}${parsed.hash}`
		: "/";
}
