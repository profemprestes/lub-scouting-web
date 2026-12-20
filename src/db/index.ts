import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (dbInstance) return dbInstance;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL no está configurada. Usá DATA_SOURCE=csv o definí DATABASE_URL en .env.'
    );
  }
  const client = postgres(url, { prepare: false });
  dbInstance = drizzle(client, { schema });
  return dbInstance;
}
