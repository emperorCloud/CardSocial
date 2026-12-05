export type Platform = 'FACEBOOK' | 'TIKTOK' | 'INSTAGRAM' | 'YOUTUBE';
export type ServiceCategory = 'FOLLOWERS' | 'LIKES' | 'VIEWS' | 'COMMENTS';
export type ServiceTier = 'ECONOMIQUE' | 'STANDARD' | 'PREMIUM';
export type PaymentMethod = 'ORANGE_MONEY' | 'MTN_MOMO';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'DISPATCHING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'PARTIAL'
  | 'REJECTED'
  | 'FAILED';

export interface PublicService {
  id: string;
  name: string;
  platform: Platform;
  category: ServiceCategory;
  tier: ServiceTier;
  description: string;
  ratePer1000Fcfa: number;
  minQuantity: number;
  maxQuantity: number;
  deliveryEstimate: string;
  isActive: boolean;
}

export interface AdminService extends PublicService {
  providerUrl: string;
  providerServiceId: number;
  providerCostFcfa: number;
}

export interface PublicSettings {
  omMerchantNumber: string;
  omMerchantName: string;
  momoMerchantNumber: string;
  momoMerchantName: string;
  adminWhatsapp: string;
  smmMockMode: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  serviceId: string;
  serviceName: string;
  platform: Platform;
  category: ServiceCategory;
  tier: ServiceTier;
  targetLink: string;
  quantity: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  transactionRef: string;
  receiptUrl: string;
  customerWhatsapp?: string;
  status: OrderStatus;
  externalOrderId?: string;
  startCount?: number;
  remains?: number;
  progressPercent: number;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTrackingRecord {
  orderNumber: string;
  serviceName: string;
  platform: Platform;
  category: ServiceCategory;
  tier: ServiceTier;
  quantity: number;
  amountFcfa: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  externalOrderId?: string;
  startCount?: number;
  remains?: number;
  progressPercent: number;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export const PLATFORMS: Platform[] = ['TIKTOK', 'INSTAGRAM', 'FACEBOOK', 'YOUTUBE'];

export const PLATFORM_LABELS: Record<Platform, string> = {
  TIKTOK: 'TikTok',
  INSTAGRAM: 'Instagram',
  FACEBOOK: 'Facebook',
  YOUTUBE: 'YouTube',
};

export const CATEGORIES: ServiceCategory[] = ['FOLLOWERS', 'VIEWS', 'LIKES', 'COMMENTS'];

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  FOLLOWERS: 'Abonnés',
  VIEWS: 'Vues',
  LIKES: 'Likes',
  COMMENTS: 'Commentaires',
};

export const TIER_META: Record<
  ServiceTier,
  { label: string; badge: string; summary: string }
> = {
  ECONOMIQUE: {
    label: 'Gamme Économique',
    badge: 'Sans garantie · No Refill',
    summary:
      'Tarif minimal pour gonfler rapidement un compteur à petit budget. Des pertes peuvent survenir sans remplacement.',
  },
  STANDARD: {
    label: 'Gamme Standard',
    badge: 'Recommandée · Garantie 30j',
    summary:
      'Meilleur rapport qualité-prix : le fournisseur remplace gratuitement les pertes pendant 30 jours (Refill 30j).',
  },
  PREMIUM: {
    label: 'Gamme Premium',
    badge: 'Profils réalistes · Drip-feed',
    summary:
      'Comptes complets avec photos/publications et ajout progressif sur plusieurs jours pour les pages professionnelles.',
  },
};

export const STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; colorClass: string }
> = {
  PENDING_PAYMENT: {
    label: 'En attente de vérification du reçu',
    shortLabel: 'Vérif. paiement',
    colorClass: 'text-[#09090B] bg-[#FACC15]/25 border-[#FACC15]',
  },
  DISPATCHING: {
    label: 'Envoi vers le fournisseur SMM',
    shortLabel: 'Envoi API',
    colorClass: 'text-[#F97316] bg-[#F97316]/10 border-[#F97316]/40',
  },
  PROCESSING: {
    label: 'Acceptée · Livraison en cours',
    shortLabel: 'En cours',
    colorClass: 'text-[#F97316] bg-[#F97316]/10 border-[#F97316]/40',
  },
  COMPLETED: {
    label: 'Livrée à 100 %',
    shortLabel: 'Terminée',
    colorClass: 'text-emerald-800 bg-emerald-50 border-emerald-300',
  },
  PARTIAL: {
    label: 'Livrée partiellement',
    shortLabel: 'Partielle',
    colorClass: 'text-amber-800 bg-amber-50 border-amber-300',
  },
  REJECTED: {
    label: 'Paiement invalide / Rejetée',
    shortLabel: 'Rejetée',
    colorClass: 'text-red-800 bg-red-50 border-red-300',
  },
  FAILED: {
    label: 'Erreur API fournisseur',
    shortLabel: 'Erreur API',
    colorClass: 'text-red-800 bg-red-50 border-red-300',
  },
};

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} FCFA`;
}

export function calculatePriceFcfa(quantity: number, ratePer1000Fcfa: number): number {
  if (!quantity || quantity <= 0 || !ratePer1000Fcfa || ratePer1000Fcfa <= 0) return 0;
  return Math.max(100, Math.ceil((quantity / 1000) * ratePer1000Fcfa));
}

export function buildWhatsAppUrl(phoneRaw: string, message: string): string {
  const digits = phoneRaw.replace(/[^\d]/g, '');
  const normalized = digits.startsWith('00') ? digits.slice(2) : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatDateFr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'À l’instant';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}
