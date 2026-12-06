import type { Platform } from '@/types/cardsocial';

export const SITE_NAME = 'CardSocial';
export const SITE_TAGLINE = 'Boost de visibilité sur les réseaux sociaux — paiement Orange Money & MTN MoMo';
export const SITE_DESCRIPTION =
  'CardSocial : commandez des abonnés, vues, likes et commentaires pour TikTok, Instagram, Facebook et YouTube. Paiement en FCFA par Orange Money ou MTN MoMo, suivi de commande en direct.';

/** URL publique du site (SEO : canonical, sitemap, Open Graph). */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prod) return `https://${prod}`;
  const preview = process.env.VERCEL_URL?.trim();
  if (preview) return `https://${preview}`;
  return 'http://localhost:3000';
}

export interface FaqItem {
  q: string;
  a: string;
}

export const HOME_FAQ: FaqItem[] = [
  {
    q: 'Comment se déroule le paiement ?',
    a: 'Vous choisissez votre service, puis vous envoyez le montant exact par Orange Money ou MTN MoMo. Vous joignez la capture d’écran et la référence reçue par SMS. Nous vérifions chaque paiement avant de lancer la commande.',
  },
  {
    q: 'Dois-je donner le mot de passe de mon compte ?',
    a: 'Jamais. Il suffit du lien public de votre compte, page ou publication. Ne communiquez votre mot de passe à personne, nous ne vous le demanderons jamais.',
  },
  {
    q: 'Quels sont les délais de livraison ?',
    a: 'Le délai estimé est indiqué sur chaque service et démarre après validation du paiement. Vous suivez l’avancement en direct avec votre code de suivi.',
  },
  {
    q: 'Quelle est la différence entre les gammes Économique, Standard et Premium ?',
    a: 'Économique : prix minimal, sans garantie de remplacement des pertes. Standard : remplacement des pertes pendant 30 jours selon le service. Premium : profils plus complets et livraison progressive, adaptée aux pages professionnelles.',
  },
  {
    q: 'Mon compte peut-il être sanctionné par la plateforme ?',
    a: 'Les réseaux sociaux n’autorisent pas l’achat d’engagement dans leurs conditions d’utilisation, et un risque existe toujours. Pour le limiter, privilégiez une livraison progressive, un compte public et des quantités raisonnables. En commandant, vous acceptez ce risque.',
  },
  {
    q: 'Que faire si ma commande échoue ou reste bloquée ?',
    a: 'Contactez-nous sur WhatsApp en indiquant votre code de suivi (CS-XXXXXXXX). Nous relançons la commande ou traitons le remboursement selon la situation.',
  },
];

interface PlatformPage {
  slug: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  benefits: { title: string; text: string }[];
  faq: FaqItem[];
}

export const PLATFORM_PAGES: Record<Platform, PlatformPage> = {
  TIKTOK: {
    slug: 'tiktok',
    h1: 'Booster votre compte TikTok',
    metaTitle: 'Abonnés, vues et likes TikTok en FCFA — Orange Money & MTN MoMo',
    metaDescription:
      'Augmentez vos abonnés, vues et likes TikTok. Paiement en FCFA par Orange Money ou MTN MoMo, tarifs dès 450 FCFA les 1 000, suivi de commande en direct.',
    intro:
      'Lancez vos vidéos plus vite : des vues pour amorcer la portée, des abonnés pour renforcer votre crédibilité. Payez en FCFA par Mobile Money et suivez la livraison en direct.',
    benefits: [
      { title: 'Vues pour lancer la portée', text: 'Donnez un premier élan à vos vidéos pour qu’elles inspirent confiance dès l’arrivée des visiteurs.' },
      { title: 'Abonnés avec garantie', text: 'La gamme Standard remplace les pertes pendant 30 jours selon le service choisi.' },
      { title: 'Lien public uniquement', text: 'Aucun mot de passe demandé : le lien de votre compte ou de votre vidéo suffit.' },
    ],
    faq: [
      { q: 'Quel lien dois-je fournir pour TikTok ?', a: 'Le lien de votre profil (tiktok.com/@votrecompte) pour les abonnés, ou celui de la vidéo pour les vues et les likes. Le compte doit être public.' },
      { q: 'Puis-je commander des vues TikTok à petit budget ?', a: 'Oui, la gamme Économique démarre à petit prix, sans garantie de remplacement des pertes.' },
    ],
  },
  INSTAGRAM: {
    slug: 'instagram',
    h1: 'Développer votre compte Instagram',
    metaTitle: 'Abonnés et likes Instagram en FCFA — Orange Money & MTN MoMo',
    metaDescription:
      'Renforcez votre crédibilité sur Instagram : abonnés, likes et vues. Paiement Mobile Money en FCFA, tarifs clairs, suivi de commande en direct.',
    intro:
      'Une page qui paraît active rassure vos clients. Choisissez la gamme adaptée à votre budget et à votre image, payez par Mobile Money et suivez chaque commande.',
    benefits: [
      { title: 'Crédibilité pour votre boutique', text: 'Un compteur d’abonnés plus solide aide vos visiteurs à vous faire confiance.' },
      { title: 'Gammes pour chaque budget', text: 'Économique, Standard ou Premium : comparez les tarifs et les garanties avant de commander.' },
      { title: 'Paiement local', text: 'Orange Money et MTN MoMo, sans carte bancaire.' },
    ],
    faq: [
      { q: 'Quel lien fournir pour Instagram ?', a: 'Le lien de votre profil (instagram.com/votrecompte) ou de la publication concernée. Votre compte doit être public pendant la livraison.' },
      { q: 'Le mot de passe est-il nécessaire ?', a: 'Non. Ne le communiquez jamais.' },
    ],
  },
  FACEBOOK: {
    slug: 'facebook',
    h1: 'Faire grandir votre page Facebook',
    metaTitle: 'Abonnés et likes Page Facebook en FCFA — Orange Money & MTN MoMo',
    metaDescription:
      'Faites grandir votre page Facebook : abonnés, likes et interactions. Paiement en FCFA par Orange Money ou MTN MoMo, gamme Standard garantie 30 jours.',
    intro:
      'Pour une page professionnelle, la régularité compte. Choisissez la gamme qui correspond à votre activité et suivez la livraison jusqu’à son terme.',
    benefits: [
      { title: 'Abonnés de page', text: 'Du plus économique au Premium à livraison progressive pour les pages professionnelles.' },
      { title: 'Garantie 30 jours (Standard)', text: 'Les pertes sont remplacées pendant 30 jours selon le service.' },
      { title: 'Suivi en direct', text: 'Un code unique pour suivre l’état de votre commande à tout moment.' },
    ],
    faq: [
      { q: 'Quel lien fournir pour Facebook ?', a: 'Le lien de votre page (facebook.com/votrepage) ou de la publication concernée.' },
      { q: 'Quelle gamme choisir pour une page d’entreprise ?', a: 'La gamme Premium propose une livraison progressive, plus naturelle pour une page professionnelle.' },
    ],
  },
  YOUTUBE: {
    slug: 'youtube',
    h1: 'Développer votre chaîne YouTube',
    metaTitle: 'Vues, abonnés et commentaires YouTube en FCFA — Orange Money & MTN MoMo',
    metaDescription:
      'Boostez vos vidéos YouTube : vues, abonnés et commentaires. Paiement Mobile Money en FCFA, tarifs transparents, suivi de commande en direct.',
    intro:
      'Donnez de la visibilité à vos vidéos longues et à vos Shorts. Tarifs affichés en FCFA, paiement par Mobile Money et suivi en direct.',
    benefits: [
      { title: 'Vues durables', text: 'Services pensés pour les vidéos longues et les Shorts.' },
      { title: 'Commentaires Premium', text: 'Livraison progressive pour une activité plus naturelle sous vos vidéos.' },
      { title: 'Transparence des prix', text: 'Tarif pour 1 000 affiché, minimum et maximum par commande.' },
    ],
    faq: [
      { q: 'Quel lien fournir pour YouTube ?', a: 'Le lien de la vidéo (youtube.com/watch ou youtu.be) ou de votre chaîne (youtube.com/@votrechaine).' },
      { q: 'Puis-je commander pour plusieurs vidéos ?', a: 'Oui : passez une commande par lien.' },
    ],
  },
};

export const SLUG_TO_PLATFORM: Record<string, Platform> = Object.fromEntries(
  (Object.keys(PLATFORM_PAGES) as Platform[]).map((p) => [PLATFORM_PAGES[p].slug, p]),
);
