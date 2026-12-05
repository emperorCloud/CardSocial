import { checkAdminPassword, setAdminCookie } from '@/lib/auth';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(req: Request) {
  return safe(async () => {
    await rateLimit(req, 'login', 8, 900);
    const body = await readJson(req);
    const passcode = str(body.passcode, 200);
    // checkAdminPassword lève ConfigError (503) si ADMIN_PASSWORD est absent ou trop court.
    if (!passcode || !checkAdminPassword(passcode)) throw new HttpError(401, 'Mot de passe incorrect.');
    await setAdminCookie();
    // Le jeton réel est dans un cookie httpOnly ; cette valeur n'est qu'un témoin pour l'interface.
    return json({ sessionToken: 'cookie' });
  });
}
