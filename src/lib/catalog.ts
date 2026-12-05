import { getPublicSettings, listServiceRows, toPublicService } from './orders';
import { DEFAULT_PUBLIC_SETTINGS } from './seed';
import type { PublicService, PublicSettings } from '@/types/cardsocial';

/** Données publiques pour le rendu serveur des pages. Dégrade proprement si la base est injoignable. */
export async function getPublicCatalog(): Promise<{ services: PublicService[]; settings: PublicSettings }> {
  try {
    const [rows, settings] = await Promise.all([listServiceRows(true), getPublicSettings()]);
    return { services: rows.map(toPublicService), settings };
  } catch (err) {
    console.error('[catalog]', err);
    return { services: [], settings: { ...DEFAULT_PUBLIC_SETTINGS, smmMockMode: false } };
  }
}
