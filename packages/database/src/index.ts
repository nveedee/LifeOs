import { Pool } from 'pg';

export const DEFAULT_DATABASE_URL = 'postgres://lifeos:lifeos@localhost:5432/lifeos';

export function createPool(connectionString = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL): Pool {
  return new Pool({ connectionString });
}
export type { Pool } from 'pg';
