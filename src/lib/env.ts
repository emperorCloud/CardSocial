import { ConfigError } from './http';

function read(name: string): string {
  return (process.env[name] ?? '').trim();
}

function required(name: string): string {
  const v = read(name);
  if (!v) throw new ConfigError(`Variable d'environnement manquante : ${name}`);
  return v;
}

export const env = {
  get databaseUrl(): string {
    const v = read('DATABASE_URL') || read('POSTGRES_URL');
    if (!v) throw new ConfigError("Variable d'environnement manquante : DATABASE_URL");
    return v;
  },
  get adminPassword(): string {
    const v = required('ADMIN_PASSWORD');
    if (v.length < 10) throw new ConfigError('ADMIN_PASSWORD doit contenir au moins 10 caractères.');
    return v;
  },
  get sessionSecret(): string {
    const v = required('SESSION_SECRET');
    if (v.length < 32) throw new ConfigError('SESSION_SECRET doit contenir au moins 32 caractères.');
    return v;
  },
  get blobConfigured(): boolean {
    return Boolean(read('BLOB_READ_WRITE_TOKEN'));
  },
  get cronSecret(): string {
    return read('CRON_SECRET');
  },
  get smmApiKey(): string {
    return read('SMM_API_KEY');
  },
};

/** Vrai uniquement sur le déploiement de production (Vercel) ou en NODE_ENV=production hors Vercel. */
export function isProductionDeployment(): boolean {
  const v = read('VERCEL_ENV');
  return v ? v === 'production' : process.env.NODE_ENV === 'production';
}

export type SmmMode = 'MOCK' | 'LIVE';

/**
 * Mode effectif du fournisseur SMM. Par défaut LIVE.
 * Le mode simulation doit être demandé explicitement et est refusé en production
 * (sauf ALLOW_MOCK_IN_PROD=true) pour éviter des commandes « livrées » qui ne partent jamais.
 */
export function resolveSmmMode(): SmmMode {
  if (read('SMM_MOCK_MODE') !== 'true') return 'LIVE';
  if (isProductionDeployment() && read('ALLOW_MOCK_IN_PROD') !== 'true') {
    throw Object.assign(new Error('mock-in-prod'), { mockInProd: true });
  }
  return 'MOCK';
}

/** Version qui ne lève jamais : pour l'affichage public/admin. */
export function smmModeLabel(): SmmMode {
  try {
    return resolveSmmMode();
  } catch {
    return 'LIVE';
  }
}

export function maskedSmmKey(): string {
  const k = env.smmApiKey;
  if (!k) return '';
  return k.length <= 8 ? '••••' : `${k.slice(0, 3)}••••${k.slice(-3)}`;
}
