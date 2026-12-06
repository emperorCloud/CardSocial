import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { PlatformIcon } from '@/components/PlatformIcon';
import { ServiceCard } from '@/components/ServiceCard';
import { getPublicCatalog } from '@/lib/catalog';
import { PLATFORM_PAGES, SLUG_TO_PLATFORM, siteUrl } from '@/lib/site';
import { CATEGORIES, CATEGORY_LABELS, PLATFORM_LABELS } from '@/types/cardsocial';

export const dynamic = 'force-dynamic';
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.values(PLATFORM_PAGES).map((p) => ({ platform: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ platform: string }> }): Promise<Metadata> {
  const { platform } = await params;
  const key = SLUG_TO_PLATFORM[platform];
  if (!key) return {};
  const page = PLATFORM_PAGES[key];
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: `/${page.slug}` },
    openGraph: { title: page.metaTitle, description: page.metaDescription, url: `/${page.slug}`, type: 'website' },
  };
}

export default async function PlatformPage({ params }: { params: Promise<{ platform: string }> }) {
  const { platform: slug } = await params;
  const key = SLUG_TO_PLATFORM[slug];
  if (!key) notFound();
  const page = PLATFORM_PAGES[key];
  const { services } = await getPublicCatalog();
  const list = services.filter((s) => s.platform === key);
  const base = siteUrl();
  const rates = list.map((s) => s.ratePer1000Fcfa);

  return (
    <>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${base}/` },
              { '@type': 'ListItem', position: 2, name: PLATFORM_LABELS[key], item: `${base}/${page.slug}` },
            ],
          },
          {
            '@type': 'Service',
            '@context': 'https://schema.org',
            name: `${PLATFORM_LABELS[key]} — boost de visibilité`,
            description: page.metaDescription,
            provider: { '@type': 'Organization', name: 'CardSocial', url: base },
            areaServed: { '@type': 'Country', name: 'Cameroun' },
            ...(rates.length
              ? {
                  offers: {
                    '@type': 'AggregateOffer',
                    priceCurrency: 'XAF',
                    lowPrice: Math.min(...rates),
                    highPrice: Math.max(...rates),
                    offerCount: rates.length,
                  },
                }
              : {}),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: page.faq.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ]}
      />

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[130px]" aria-hidden="true" />
        <div className="container-x relative pb-12 pt-14 lg:pt-20">
          <nav aria-label="Fil d’Ariane" className="text-sm text-zinc-500">
            <Link href="/" className="hover:text-white">Accueil</Link> <span aria-hidden="true">/</span>{' '}
            <span className="text-zinc-300">{PLATFORM_LABELS[key]}</span>
          </nav>
          <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-brand-400">
            <PlatformIcon platform={key} className="h-7 w-7" />
          </div>
          <h1 className="section-title mt-6 max-w-3xl">{page.h1}</h1>
          <p className="section-lead">{page.intro}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/commander" className="btn btn-primary btn-lg">
              Commander <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/tarifs" className="btn btn-ghost btn-lg">Comparer tous les tarifs</Link>
          </div>
        </div>
      </section>

      <section className="container-x py-10">
        <ul className="grid gap-4 md:grid-cols-3">
          {page.benefits.map((b) => (
            <li key={b.title} className="card p-6">
              <h2 className="text-lg font-bold text-white">{b.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{b.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-x py-10" aria-labelledby="services-plateforme">
        <h2 id="services-plateforme" className="section-title">Services {PLATFORM_LABELS[key]}</h2>
        {list.length === 0 ? (
          <p className="card mt-8 p-10 text-center text-zinc-400">Les services {PLATFORM_LABELS[key]} seront bientôt disponibles.</p>
        ) : (
          CATEGORIES.filter((c) => list.some((s) => s.category === c)).map((c) => (
            <div key={c} className="mt-10">
              <h3 className="mb-4 text-xl font-bold text-zinc-200">{CATEGORY_LABELS[c]} {PLATFORM_LABELS[key]}</h3>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.filter((s) => s.category === c).map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      <section className="container-x py-12">
        <div className="mx-auto max-w-3xl">
          <h2 className="section-title">Questions sur {PLATFORM_LABELS[key]}</h2>
          <div className="mt-8 divide-y divide-white/8 rounded-2xl border border-white/8 bg-ink-800/40">
            {page.faq.map((f) => (
              <details key={f.q} className="group p-6">
                <summary className="flex cursor-pointer items-center justify-between gap-6 font-semibold text-white">
                  {f.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180 group-open:text-brand-400" />
                </summary>
                <p className="mt-4 text-[15px] leading-relaxed text-zinc-400">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
