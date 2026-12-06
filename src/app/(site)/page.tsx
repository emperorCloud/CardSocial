import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, ChevronDown, Coins, Gauge, KeyRound, Layers, MapPin, MessageCircle, Radar, ShieldCheck, Smartphone, Zap,
} from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { PlatformIcon } from '@/components/PlatformIcon';
import { TierBadge, IconCheck } from '@/components/ui';
import { getPublicCatalog } from '@/lib/catalog';
import { HOME_FAQ, PLATFORM_PAGES, SITE_DESCRIPTION } from '@/lib/site';
import {
  CATEGORY_LABELS, PLATFORM_LABELS, PLATFORMS, formatFcfa, type PublicService,
} from '@/types/cardsocial';

export const metadata: Metadata = {
  title: { absolute: 'CardSocial — Abonnés, vues et likes en FCFA | Orange Money & MTN MoMo' },
  description: SITE_DESCRIPTION,
  alternates: { canonical: '/' },
};

const STEPS = [
  { icon: Zap, title: 'Choisissez', text: 'Sélectionnez la plateforme, le service et la quantité. Le prix s’affiche en FCFA, sans surprise.' },
  { icon: Smartphone, title: 'Payez en Mobile Money', text: 'Envoyez le montant exact par Orange Money ou MTN MoMo, puis joignez la capture et la référence SMS.' },
  { icon: BadgeCheck, title: 'Nous vérifions', text: 'Chaque paiement est contrôlé avant le lancement de votre commande.' },
  { icon: Radar, title: 'Suivez en direct', text: 'Avec votre code de suivi, voyez la progression jusqu’à la livraison complète.' },
];

function minRate(services: PublicService[], platform: string) {
  const rates = services.filter((s) => s.platform === platform).map((s) => s.ratePer1000Fcfa);
  return rates.length ? Math.min(...rates) : null;
}

const CITIES = ['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Bamenda', 'Maroua', 'Ngaoundéré', 'Bertoua', 'Limbé', 'Kribi', 'Ebolowa', 'Buea'];

const BENEFITS = [
  { icon: Smartphone, t: 'Paiement 100 % local', d: 'Orange Money et MTN MoMo : pas de carte bancaire, pas de conversion.' },
  { icon: Coins, t: 'Prix clairs en FCFA', d: 'Tarif pour 1 000 affiché, total calculé avant de payer.' },
  { icon: Radar, t: 'Suivi en direct', d: 'Un code unique et une page de suivi qui se met à jour seule.' },
  { icon: KeyRound, t: 'Aucun mot de passe', d: 'Le lien public de votre compte suffit, jamais vos identifiants.' },
  { icon: Layers, t: 'Gammes lisibles', d: 'Économique, Standard (garantie 30 jours) ou Premium progressif.' },
  { icon: Gauge, t: 'Quantités flexibles', d: 'Des petits lots aux grosses campagnes, minimum et maximum affichés.' },
  { icon: ShieldCheck, t: 'Paiement vérifié', d: 'Chaque transaction est contrôlée avant le lancement.' },
  { icon: MessageCircle, t: 'Support WhatsApp', d: 'Une question sur une commande ? Écrivez-nous avec votre code.' },
];

export default async function HomePage() {
  const { services } = await getPublicCatalog();
  const cheapest = services.length ? Math.min(...services.map((s) => s.ratePer1000Fcfa)) : null;
  const popular = [...services]
    .filter((s) => s.tier === 'STANDARD')
    .concat(services.filter((s) => s.tier !== 'STANDARD'))
    .slice(0, 6);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: HOME_FAQ.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        }}
      />

      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/20 blur-[140px]" aria-hidden="true" />

        <div className="container-x relative grid items-center gap-14 pb-20 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-20">
          <div className="animate-fade-up">
            <span className="chip border-brand-500/30 bg-brand-500/10 text-brand-300">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400 animate-pulse-soft" />
              Paiement Orange Money &amp; MTN MoMo · en FCFA
            </span>
            <h1 className="mt-6 text-[2.6rem] font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-[4.25rem]">
              Donnez de l’élan à vos <span className="text-gradient">réseaux sociaux.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-400">
              Abonnés, vues, likes et commentaires pour TikTok, Instagram, Facebook et YouTube. Tarifs clairs, paiement local,
              suivi de commande en direct.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/commander" className="btn btn-primary btn-lg">
                Commander maintenant <ArrowRight className="h-5 w-5" />
              </Link>
              <Link href="/tarifs" className="btn btn-ghost btn-lg">
                Voir les tarifs
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-zinc-400">
              {['Aucun mot de passe demandé', 'Suivi en direct', 'Support WhatsApp'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 text-brand-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-4 rounded-[2.2rem] bg-gradient-to-br from-brand-500/30 via-transparent to-brand-300/10 blur-2xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-ink-800 shadow-2xl">
              <Image
                src="/images/creator.webp"
                alt="Créateur de contenu filmant une vidéo avec son smartphone"
                width={1200}
                height={896}
                priority
                sizes="(min-width: 1024px) 520px, 100vw"
                className="aspect-[4/4.3] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950/70 via-transparent to-transparent" aria-hidden="true" />
            </div>

            <div className="glass absolute -left-3 bottom-8 w-[250px] rounded-2xl p-4 shadow-xl animate-float sm:-left-8">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">Suivi de commande</span>
                <span className="text-brand-300">En cours</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[68%] rounded-full bg-brand-gradient" />
              </div>
              <p className="mt-2.5 text-[11px] text-zinc-400">Livraison progressive · mise à jour en direct</p>
            </div>

            <div className="glass absolute -right-2 top-8 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-xl sm:-right-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF7900] text-[11px] font-black text-white">OM</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFCC00] text-[11px] font-black text-black">MoMo</span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Bande de chiffres (faits vérifiables) ───────── */}
      <section aria-label="En bref" className="border-y border-white/8 bg-ink-900/60">
        <dl className="container-x grid grid-cols-2 gap-y-8 py-10 lg:grid-cols-4">
          {[
            { v: '4', l: 'plateformes couvertes' },
            { v: '2', l: 'moyens de paiement locaux' },
            { v: cheapest ? formatFcfa(cheapest) : '—', l: 'tarif d’entrée / 1 000' },
            { v: '24/7', l: 'suivi de commande en ligne' },
          ].map((x) => (
            <div key={x.l} className="text-center">
              <dt className="sr-only">{x.l}</dt>
              <dd className="font-display text-3xl font-extrabold text-gradient sm:text-4xl">{x.v}</dd>
              <p className="mt-1 text-sm text-zinc-400">{x.l}</p>
            </div>
          ))}
        </dl>
      </section>

      {/* ───────── Plateformes ───────── */}
      <section className="container-x py-16 lg:py-24" aria-labelledby="plateformes">
        <p className="eyebrow">Plateformes</p>
        <h2 id="plateformes" className="section-title mt-3">Choisissez votre réseau.</h2>
        <p className="section-lead">Des services pensés pour chaque plateforme, du plus économique au Premium.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORMS.map((p) => {
            const rate = minRate(services, p);
            return (
              <Link key={p} href={`/${PLATFORM_PAGES[p].slug}`} className="card card-hover group relative overflow-hidden p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-brand-400 transition group-hover:bg-brand-500/15">
                  <PlatformIcon platform={p} className="h-6 w-6" />
                </div>
                <h3 className="mt-6 text-xl font-bold text-white">{PLATFORM_LABELS[p]}</h3>
                <p className="mt-1 text-sm text-zinc-400">
                  {rate ? (
                    <>
                      dès <span className="font-semibold text-zinc-200">{formatFcfa(rate)}</span> / 1 000
                    </>
                  ) : (
                    'Services bientôt disponibles'
                  )}
                </p>
                <ArrowRight className="absolute right-5 top-6 h-5 w-5 -translate-x-1 text-zinc-600 opacity-0 transition group-hover:translate-x-0 group-hover:text-brand-400 group-hover:opacity-100" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ───────── Comment ça marche ───────── */}
      <section id="fonctionnement" className="border-y border-white/8 bg-ink-900/50 py-16 lg:py-24" aria-labelledby="etapes">
        <div className="container-x">
          <p className="eyebrow">Comment ça marche</p>
          <h2 id="etapes" className="section-title mt-3">Simple, local, transparent.</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card relative p-6">
                <span className="font-display text-5xl font-extrabold text-white/[0.06]">0{i + 1}</span>
                <div className="mt-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/12 text-brand-400">
                  <s.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Services populaires ───────── */}
      {popular.length > 0 && (
        <section className="container-x py-16 lg:py-24" aria-labelledby="populaires">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Services</p>
              <h2 id="populaires" className="section-title mt-3">Les plus demandés.</h2>
            </div>
            <Link href="/tarifs" className="btn btn-ghost btn-sm self-start sm:self-auto">
              Tous les tarifs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {popular.map((s) => (
              <article key={s.id} className="card card-hover flex flex-col p-6">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-medium text-zinc-300">
                    <PlatformIcon platform={s.platform} className="h-4 w-4 text-brand-400" />
                    {PLATFORM_LABELS[s.platform]} · {CATEGORY_LABELS[s.category]}
                  </span>
                  <TierBadge tier={s.tier} />
                </div>
                <h3 className="mt-5 text-lg font-bold leading-snug text-white">{s.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">{s.description}</p>
                <div className="mt-auto flex items-end justify-between pt-6">
                  <div>
                    <p className="font-display text-2xl font-extrabold text-white">{formatFcfa(s.ratePer1000Fcfa)}</p>
                    <p className="text-xs text-zinc-500">pour 1 000 · {s.deliveryEstimate}</p>
                  </div>
                  <Link href={`/commander?service=${encodeURIComponent(s.id)}`} className="btn btn-primary btn-sm">
                    Commander
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ───────── Avantages ───────── */}
      <section className="container-x pb-8" aria-labelledby="pourquoi">
        <p className="eyebrow">Pourquoi CardSocial</p>
        <h2 id="pourquoi" className="section-title mt-3 max-w-3xl">Pensé pour le Mobile Money.</h2>
        <p className="section-lead">Tout ce qu’il faut pour booster vos comptes simplement, sans carte bancaire ni conversion de devise.</p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((f) => (
            <li key={f.t} className="card card-hover p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500/12 text-brand-400">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-bold text-white">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{f.d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────── Couverture locale ───────── */}
      <section className="container-x py-16 lg:py-24" aria-labelledby="couverture">
        <div className="card flex flex-col gap-8 p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="eyebrow">Partout au Cameroun</p>
            <h2 id="couverture" className="section-title mt-3">Commandez où que vous soyez.</h2>
            <p className="section-lead">
              Du smartphone à la boutique : si vous avez Orange Money ou MTN MoMo, vous pouvez commander et suivre votre livraison en ligne.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 lg:max-w-md lg:justify-end">
            {CITIES.map((c) => (
              <li key={c} className="chip">
                <MapPin className="h-3.5 w-3.5 text-brand-400" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section id="faq" className="container-x pb-16 lg:pb-24" aria-labelledby="faq-titre">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">FAQ</p>
          <h2 id="faq-titre" className="section-title mt-3">Questions fréquentes.</h2>
          <div className="mt-10 divide-y divide-white/8 rounded-2xl border border-white/8 bg-ink-800/40">
            {HOME_FAQ.map((f) => (
              <details key={f.q} className="group p-6">
                <summary className="flex cursor-pointer items-center justify-between gap-6 text-left font-semibold text-white">
                  {f.q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-zinc-500 transition group-open:rotate-180 group-open:text-brand-400" />
                </summary>
                <p className="mt-4 text-[15px] leading-relaxed text-zinc-400">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── CTA final ───────── */}
      <section className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] border border-brand-500/25 bg-ink-800 px-8 py-14 text-center sm:px-16">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/20 via-transparent to-brand-300/10" aria-hidden="true" />
          <h2 className="relative text-3xl font-extrabold text-white sm:text-5xl">Prêt à passer à la vitesse supérieure ?</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-zinc-300">Votre première commande en moins de deux minutes.</p>
          <Link href="/commander" className="btn btn-primary btn-lg relative mt-8">
            Commander maintenant <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </>
  );
}
