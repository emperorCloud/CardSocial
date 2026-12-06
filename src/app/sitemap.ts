import type { MetadataRoute } from 'next';
import { PLATFORM_PAGES, siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...Object.values(PLATFORM_PAGES).map((p) => ({
      url: `${base}/${p.slug}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    { url: `${base}/tarifs`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/commander`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/conditions`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
