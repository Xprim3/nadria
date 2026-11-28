import { neon } from "@neondatabase/serverless";

export type Sql = ReturnType<typeof neon>;

export function getDatabaseUrl() {
  return process.env.DATABASE_URL?.trim() || null;
}

export function getSql(): Sql | null {
  const url = getDatabaseUrl();
  if (!url) return null;
  return neon(url);
}

export function requireSql(): Sql {
  const sql = getSql();
  if (!sql) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return sql;
}

export function rowsAsArray<T>(result: unknown): T[] {
  return Array.isArray(result) ? (result as T[]) : [];
}

export function firstRow<T>(result: unknown): T | undefined {
  return rowsAsArray<T>(result)[0];
}