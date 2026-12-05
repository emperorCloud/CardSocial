import { createHash, randomBytes } from 'node:crypto';
import { put } from '@vercel/blob';
import { env } from '@/lib/env';
import { ConfigError, HttpError, json, safe } from '@/lib/http';
import { query } from '@/lib/db';
import { rateLimit } from '@/lib/rate-limit';

export const maxDuration = 30;

// Limite de corps de requête des fonctions Vercel ≈ 4,5 Mo : le client réduit les images avant l'envoi.
const MAX_BYTES = 4 * 1024 * 1024;

function detectImage(buf: Buffer): { ext: string; type: string } | null {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return { ext: 'png', type: 'image/png' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' };
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return { ext: 'webp', type: 'image/webp' };
  return null;
}

export async function POST(req: Request) {
  return safe(async () => {
    await rateLimit(req, 'upload', 12, 600);
    if (!env.blobConfigured) throw new ConfigError('BLOB_READ_WRITE_TOKEN manquant');

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new HttpError(400, 'Formulaire invalide.');
    }
    const file = form.get('file');
    if (!(file instanceof File)) throw new HttpError(400, 'Aucun fichier reçu.');
    if (file.size > MAX_BYTES) throw new HttpError(413, 'Le fichier dépasse 4 Mo.');

    const buf = Buffer.from(await file.arrayBuffer());
    const kind = detectImage(buf);
    if (!kind) throw new HttpError(400, 'Format invalide. Importez une capture PNG, JPG ou WEBP.');

    const sha256 = createHash('sha256').update(buf).digest('hex');
    const blob = await put(`receipts/${randomBytes(12).toString('hex')}.${kind.ext}`, buf, {
      access: 'public',
      contentType: kind.type,
      addRandomSuffix: true,
    });
    await query(`INSERT INTO receipts (url, sha256) VALUES ($1, $2) ON CONFLICT (url) DO NOTHING`, [blob.url, sha256]);
    return json({ url: blob.url });
  });
}
