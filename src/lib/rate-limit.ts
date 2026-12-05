import { query } from './db';
import { HttpError } from './http';

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

/** Limiteur à fenêtre fixe, stocké en base (fonctionne en serverless multi-instances). */
export async function rateLimit(
  req: Request,
  bucket: string,
  limit: number,
  windowSec: number,
): Promise<void> {
  const key = `${bucket}:${clientIp(req)}`;
  const rows = await query<{ count: number }>(
    `INSERT INTO rate_limits (key, count, reset_at)
     VALUES ($1, 1, now() + make_interval(secs => $2::double precision))
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
       reset_at = CASE WHEN rate_limits.reset_at <= now()
                       THEN now() + make_interval(secs => $2::double precision)
                       ELSE rate_limits.reset_at END
     RETURNING count`,
    [key, windowSec],
  );
  if (Math.random() < 0.01) {
    void query(`DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'`).catch(() => undefined);
  }
  if ((rows[0]?.count ?? 0) > limit) {
    throw new HttpError(429, 'Trop de requêtes. Réessayez dans quelques instants.');
  }
}
