import { rawQuery } from './neon';
import { ensureSchema } from './schema';

let ready: Promise<void> | null = null;

/** Requête paramétrée ; crée le schéma au premier appel de chaque instance. */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (!ready) {
    ready = ensureSchema().catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return rawQuery<T>(text, params);
}
