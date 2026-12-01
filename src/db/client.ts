import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/lib/env";

import * as schema from "./schema";

let sql: ReturnType<typeof postgres> | null = null;
let database: PostgresJsDatabase<typeof schema> | null = null;

export function getDb(): PostgresJsDatabase<typeof schema> {
  if (database) return database;

  const url = env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required to use the database.");

  sql = postgres(url, { max: 1, prepare: false });
  database = drizzle(sql, { schema });
  return database;
}

export async function closeDb(): Promise<void> {
  await sql?.end({ timeout: 5 });
  sql = null;
  database = null;
}
