import { cache } from 'react';
import { getPublicSettings, listServiceRows, toPublicService } from './orders';
import { DEFAULT_PUBLIC_SETTINGS } from './seed';
import type { PublicService, PublicSettings } from '@/types/cardsocial';

/** Données publiques pour le rendu serveur (dédupliquées par requête). Dégrade proprement si la base est injoignable. */
export const getPublicCatalog = cache(
  async (): Promise<{ services: PublicService[]; settings: PublicSettings; ok: boolean }> => {
    try {
      const [rows, settings] = await Promise.all([listServiceRows(true), getPublicSettings()]);
      return { services: rows.map(toPublicService), settings, ok: true };
    } catch (err) {
      console.error('[catalog]', err);
      return { services: [], settings: { ...DEFAULT_PUBLIC_SETTINGS, smmMockMode: false }, ok: false };
    }
  },
);
