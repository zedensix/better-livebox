// Simple in-memory cache
const cacheStore = new Map<string, { data: unknown; expires: number }>();
const cacheTtl = 30 * 1000; // 30 seconds

export function getCached<T>(key: string): T | null {
	const cached = cacheStore.get(key);
	if (cached && cached.expires > Date.now()) {
		return cached.data as T;
	}
	cacheStore.delete(key);
	return null;
}

export function setCache<T>(key: string, data: T): T {
	cacheStore.set(key, { data, expires: Date.now() + cacheTtl });
	return data;
}

export function clearCache(filter?: string[]) {
	if (!filter) {
		cacheStore.clear();
	} else {
		for (const key of cacheStore.keys()) {
			if (filter.includes(key)) {
				cacheStore.delete(key);
			}
		}
	}
}

export const cache = {
	get: getCached,
	set: setCache,
	clear: clearCache,
};
