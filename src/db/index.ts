import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is required. Copy .env.example to .env and configure DATABASE_URL.");
}

const globalForDb = globalThis as typeof globalThis & {
  __careerXPostgresPool?: Pool;
};

export const pool =
  globalForDb.__careerXPostgresPool ??
  new Pool({
    connectionString: databaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__careerXPostgresPool = pool;
}

export const db = drizzle(pool, { schema });
export { schema };
