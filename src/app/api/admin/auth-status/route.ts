import { hasAdminSession } from '@/lib/auth';
import { json, safe } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET() {
  return safe(async () =>
    json({
      // L'ancien flux « premier arrivé définit le mot de passe » n'existe plus :
      // le mot de passe vient uniquement de ADMIN_PASSWORD.
      hasConfiguredPasscode: true,
      usesEnvPasscode: true,
      sessionValid: await hasAdminSession(),
    }),
  );
}
