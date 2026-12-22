/** Counts attempts per key over a sliding window, in memory, to slow down guessing. */
export class RateLimiter {
	readonly #attempts = new Map<string, number[]>();

	constructor(
		readonly limit: number,
		readonly windowMs: number,
	) {}

	blocked(key: string): boolean {
		return this.#recent(key).length >= this.limit;
	}

	hit(key: string): void {
		this.#attempts.set(key, [...this.#recent(key), Date.now()]);
	}

	reset(key: string): void {
		this.#attempts.delete(key);
	}

	#recent(key: string): number[] {
		const since = Date.now() - this.windowMs;
		return (this.#attempts.get(key) ?? []).filter((time) => time > since);
	}
}
