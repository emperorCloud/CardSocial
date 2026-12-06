import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

// L'URL secrète de l'administration n'est volontairement jamais mentionnée ici.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/suivi'] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
