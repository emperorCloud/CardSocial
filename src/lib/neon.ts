import { neon } from '@neondatabase/serverless';
import { env } from './env';

let client: ReturnType<typeof neon> | null = null;

function getClient() {
  if (!client) client = neon(env.databaseUrl);
  return client;
}

/** Requête paramétrée directe (sans garantie que le schéma existe). */
export async function rawQuery<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const rows = await getClient().query(text, params as unknown[]);
  return rows as unknown as T[];
}
