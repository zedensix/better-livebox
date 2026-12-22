import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { type BunSQLiteDatabase, drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "#lib/server/db/schema.ts";
import { DATA_PATH } from "$app/env/private";

export type AppDatabase = BunSQLiteDatabase<typeof schema>;

// One connection per process, kept on globalThis so Vite's HMR reloads don't open more.
const connection = globalThis as unknown as {
	__betterLiveboxSqlite?: Database;
	__betterLiveboxDb?: AppDatabase;
};

function sqlite(): Database {
	if (connection.__betterLiveboxSqlite) return connection.__betterLiveboxSqlite;
	mkdirSync(dirname(DATA_PATH), { recursive: true });
	const database = new Database(DATA_PATH, { create: true, strict: true });
	database.exec("PRAGMA journal_mode = WAL");
	database.exec("PRAGMA synchronous = NORMAL");
	database.exec("PRAGMA foreign_keys = ON");
	database.exec("PRAGMA busy_timeout = 5000");
	connection.__betterLiveboxSqlite = database;
	return database;
}

export function getDb(): AppDatabase {
	connection.__betterLiveboxDb ??= drizzle({ client: sqlite(), schema });
	return connection.__betterLiveboxDb;
}

/** Applies every pending migration from `drizzle/` in the working directory. Runs from `init` at boot. */
export function migrateDb(): void {
	const tables = (name: string) =>
		sqlite()
			.query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
			.get(name);
	if (tables("user") && !tables("__drizzle_migrations")) {
		throw new Error(
			`${DATA_PATH} was created by a build without migrations. Delete it and run the setup again.`,
		);
	}
	migrate(getDb(), { migrationsFolder: join(process.cwd(), "drizzle") });
}
