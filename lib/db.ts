import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

export { sql };

// Helper types for database results
export type QueryResult<T> = T[];

// Execute a query and return typed results
export async function query<T>(
  queryString: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await sql.query(queryString, params);
  return result as T[];
}

// Execute a query and return a single result
export async function queryOne<T>(
  queryString: string,
  params: unknown[] = []
): Promise<T | null> {
  const results = await query<T>(queryString, params);
  return results[0] || null;
}
