'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calculator,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AdminService,
  buildWhatsAppUrl,
  CATEGORIES,
  CATEGORY_LABELS,
  formatDateFr,
  formatFcfa,
  OrderRecord,
  OrderStatus,
  Platform,
  PLATFORM_LABELS,
  PLATFORMS,
  PublicSettings,
  ServiceCategory,
  ServiceTier,
  STATUS_META,
  TIER_META,
} from '@/types/cardsocial';
import { PlatformIcon } from './PlatformIcon';

type AdminTab = 'orders' | 'analytics' | 'services' | 'settings';

interface AdminPageProps {
  onPublicDataRefresh: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onPublicDataRefresh }) => {
  // Password-only session token (held strictly in React memory, NO Gmail)
  const [sessionToken, setSessionToken] = useState<string>('');
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [hasConfiguredPasscode, setHasConfiguredPasscode] = useState<boolean>(true);
  const [usesEnvPasscode, setUsesEnvPasscode] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordConfirm, setPasswordConfirm] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);

  // Admin data
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [settings, setSettings] = useState<PublicSettings>({
    omMerchantNumber: '',
    omMerchantName: '',
    momoMerchantNumber: '',
    momoMerchantName: '',
    adminWhatsapp: '',
    smmMockMode: true,
  });
  const [maskedSmmKey, setMaskedSmmKey] = useState<string>('');
  const [dataLoading, setDataLoading] = useState<boolean>(false);

  // Orders filters & actions
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'ORANGE_MONEY' | 'MTN_MOMO'>('ALL');
  const [proofModalOrder, setProofModalOrder] = useState<OrderRecord | null>(null);
  const [dispatchingNum, setDispatchingNum] = useState<string>('');
  const [syncingCron, setSyncingCron] = useState<boolean>(false);
  const [lastSyncLabel, setLastSyncLabel] = useState<string>('');
  const [actionBanner, setActionBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Service Editor + Margin Calculator state
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcPlatform, setSvcPlatform] = useState<Platform>('FACEBOOK');
  const [svcCategory, setSvcCategory] = useState<ServiceCategory>('FOLLOWERS');
  const [svcTier, setSvcTier] = useState<ServiceTier>('STANDARD');
  const [svcDescription, setSvcDescription] = useState('');
  const [svcProviderUrl, setSvcProviderUrl] = useState('');
  const [svcProviderId, setSvcProviderId] = useState<number>(3021);
  const [svcProviderCost, setSvcProviderCost] = useState<number>(1100);
  const [svcRateFcfa, setSvcRateFcfa] = useState<number>(2500);
  const [svcMin, setSvcMin] = useState<number>(100);
  const [svcMax, setSvcMax] = useState<number>(50000);
  const [svcEstimate, setSvcEstimate] = useState('1 à 4 heures');
  const [svcActive, setSvcActive] = useState(true);
  const [savingService, setSavingService] = useState(false);

  // Settings Form state
  const [omNumber, setOmNumber] = useState('');
  const [omName, setOmName] = useState('');
  const [momoNumber, setMomoNumber] = useState('');
  const [momoName, setMomoName] = useState('');
  const [adminWa, setAdminWa] = useState('');
  const [smmMockMode, setSmmMockMode] = useState(true);
  const [smmApiKeyInput, setSmmApiKeyInput] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Initial auth status check
  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data: { hasConfiguredPasscode: boolean; usesEnvPasscode: boolean; sessionValid?: boolean }) => {
        setHasConfiguredPasscode(data.hasConfiguredPasscode);
        setUsesEnvPasscode(data.usesEnvPasscode);
        // La session admin vit dans un cookie httpOnly : le jeton côté React n'est qu'un témoin.
        if (data.sessionValid) setSessionToken('cookie');
      })
      .catch(() => undefined)
      .finally(() => setStatusLoading(false));
  }, []);

  const loadDashboard = useCallback(async (token: string) => {
    setDataLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setSessionToken('');
        return;
      }
      const data = (await res.json()) as {
        orders: OrderRecord[];
        services: AdminService[];
        settings: PublicSettings;
        maskedSmmApiKey: string;
      };
      setOrders(data.orders || []);
      setServices(data.services || []);
      if (data.settings) {
        setSettings(data.settings);
        setOmNumber(data.settings.omMerchantNumber);
        setOmName(data.settings.omMerchantName);
        setMomoNumber(data.settings.momoMerchantNumber);
        setMomoName(data.settings.momoMerchantName);
        setAdminWa(data.settings.adminWhatsapp);
        setSmmMockMode(data.settings.smmMockMode);
      }
      setMaskedSmmKey(data.maskedSmmApiKey || '');
    } catch {
      setActionBanner({ type: 'err', text: 'Impossible de charger les données admin.' });
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionToken) {
      void loadDashboard(sessionToken);
    }
  }, [sessionToken, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!hasConfiguredPasscode && passwordInput !== passwordConfirm) {
      setAuthError('Les deux mots de passe saisis ne correspondent pas.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const endpoint = hasConfiguredPasscode
        ? '/api/admin/login'
        : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passwordInput }),
      });
      const data = (await res.json()) as { sessionToken?: string; error?: string };
      if (!res.ok || !data.sessionToken) {
        throw new Error(data.error || 'Mot de passe refusé.');
      }
      setSessionToken(data.sessionToken);
      setHasConfiguredPasscode(true);
      setPasswordInput('');
      setPasswordConfirm('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Erreur d’authentification.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const runCronSync = useCallback(
    async (silent = false) => {
      if (!sessionToken) return;
      if (!silent) setSyncingCron(true);
      try {
        const res = await fetch('/api/cron/sync-orders', {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        const data = (await res.json()) as {
          updatedCount?: number;
          orders?: OrderRecord[];
        };
        if (res.ok && Array.isArray(data.orders)) {
          setOrders(data.orders);
          setLastSyncLabel(
            new Intl.DateTimeFormat('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }).format(new Date()),
          );
          if (!silent) {
            setActionBanner({
              type: 'ok',
              text: `Synchronisation terminée (${data.updatedCount || 0} mise(s) à jour via /api/cron/sync-orders).`,
            });
          }
        }
      } catch {
        if (!silent) {
          setActionBanner({ type: 'err', text: 'Erreur lors de la synchronisation Cron.' });
        }
      } finally {
        if (!silent) setSyncingCron(false);
      }
    },
    [sessionToken],
  );

  // Auto-sync processing orders every 20s while admin panel is open
  useEffect(() => {
    if (!sessionToken) return;
    const timer = setInterval(() => {
      void runCronSync(true);
    }, 20000);
    return () => clearInterval(timer);
  }, [sessionToken, runCronSync]);

  const handleDispatchOrder = async (orderNumber: string) => {
    if (!sessionToken) return;
    setDispatchingNum(orderNumber);
    setActionBanner(null);
    try {
      const res = await fetch('/api/smm/dispatch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ orderNumber }),
      });
      const data = (await res.json()) as {
        order?: OrderRecord;
        mode?: string;
        error?: string;
      };
      if (!res.ok || !data.order) {
        if (data.order) {
          setOrders((prev) =>
            prev.map((o) => (o.orderNumber === orderNumber ? data.order! : o)),
          );
        }
        throw new Error(data.error || 'Échec du lancement API SMM.');
      }
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? data.order! : o)),
      );
      setActionBanner({
        type: 'ok',
        text: `Commande ${orderNumber} validée et transmise à l’API SMM (ID #${data.order.externalOrderId} · ${data.mode}).`,
      });
    } catch (err: unknown) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors du lancement API.',
      });
    } finally {
      setDispatchingNum('');
    }
  };

  const handleRejectOrder = async (orderNumber: string) => {
    if (!sessionToken) return;
    setDispatchingNum(orderNumber);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          adminNote: 'Reçu Mobile Money invalide ou référence SMS introuvable',
        }),
      });
      const data = (await res.json()) as { order?: OrderRecord; error?: string };
      if (!res.ok || !data.order) throw new Error(data.error || 'Échec du rejet.');
      setOrders((prev) =>
        prev.map((o) => (o.orderNumber === orderNumber ? data.order! : o)),
      );
      setActionBanner({ type: 'ok', text: `Commande ${orderNumber} rejetée.` });
    } catch (err: unknown) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Impossible de rejeter la commande.',
      });
    } finally {
      setDispatchingNum('');
    }
  };

  const openNewService = () => {
    setEditingId(null);
    setSvcName('');
    setSvcPlatform('FACEBOOK');
    setSvcCategory('FOLLOWERS');
    setSvcTier('STANDARD');
    setSvcDescription('');
    setSvcProviderUrl('');
    setSvcProviderId(3021);
    setSvcProviderCost(1000);
    setSvcRateFcfa(2200);
    setSvcMin(100);
    setSvcMax(50000);
    setSvcEstimate('1 à 4 heures');
    setSvcActive(true);
    setShowServiceForm(true);
  };

  const openEditService = (svc: AdminService) => {
    setEditingId(svc.id);
    setSvcName(svc.name);
    setSvcPlatform(svc.platform);
    setSvcCategory(svc.category);
    setSvcTier(svc.tier);
    setSvcDescription(svc.description);
    setSvcProviderUrl(svc.providerUrl);
    setSvcProviderId(svc.providerServiceId);
    setSvcProviderCost(svc.providerCostFcfa || 0);
    setSvcRateFcfa(svc.ratePer1000Fcfa);
    setSvcMin(svc.minQuantity);
    setSvcMax(svc.maxQuantity);
    setSvcEstimate(svc.deliveryEstimate);
    setSvcActive(svc.isActive);
    setShowServiceForm(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSavingService(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          id: editingId || undefined,
          name: svcName,
          platform: svcPlatform,
          category: svcCategory,
          tier: svcTier,
          description: svcDescription,
          providerUrl: svcProviderUrl,
          providerServiceId: svcProviderId,
          providerCostFcfa: svcProviderCost,
          ratePer1000Fcfa: svcRateFcfa,
          minQuantity: svcMin,
          maxQuantity: svcMax,
          deliveryEstimate: svcEstimate,
          isActive: svcActive,
        }),
      });
      const data = (await res.json()) as { services?: AdminService[]; error?: string };
      if (!res.ok || !data.services) {
        throw new Error(data.error || 'Échec de sauvegarde.');
      }
      setServices(data.services);
      setShowServiceForm(false);
      onPublicDataRefresh();
      setActionBanner({
        type: 'ok',
        text: editingId
          ? 'Service et tarif FCFA mis à jour immédiatement sur le site.'
          : 'Nouveau service ajouté au catalogue public.',
      });
    } catch (err: unknown) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
      });
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(`/api/admin/services/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      const data = (await res.json()) as { services?: AdminService[]; error?: string };
      if (res.ok && data.services) {
        setServices(data.services);
        onPublicDataRefresh();
      } else {
        setActionBanner({ type: 'err', text: data.error || 'Suppression impossible.' });
      }
    } catch {
      setActionBanner({ type: 'err', text: 'Suppression impossible.' });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionToken) return;
    setSavingSettings(true);
    setActionBanner(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          omMerchantNumber: omNumber,
          omMerchantName: omName,
          momoMerchantNumber: momoNumber,
          momoMerchantName: momoName,
          adminWhatsapp: adminWa,
        }),
      });
      const data = (await res.json()) as {
        settings?: PublicSettings;
        maskedSmmApiKey?: string;
        error?: string;
      };
      if (!res.ok || !data.settings) throw new Error(data.error || 'Erreur de sauvegarde.');
      setSettings(data.settings);
      setMaskedSmmKey(data.maskedSmmApiKey || '');
      setSmmApiKeyInput('');
      onPublicDataRefresh();
      setActionBanner({ type: 'ok', text: 'Paramètres marchands & API enregistrés.' });
    } catch (err: unknown) {
      setActionBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Erreur de sauvegarde.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  // Margin suggestions (×1.5, ×2.0, ×2.5 accounting for ~3.5% Mobile Money fee)
  const marginSuggestions = useMemo(() => {
    const cost = Math.max(0, Number(svcProviderCost) || 0);
    const feeFactor = 1.035;
    return {
      x15: Math.ceil((cost * 1.5 * feeFactor) / 50) * 50,
      x20: Math.ceil((cost * 2.0 * feeFactor) / 50) * 50,
      x25: Math.ceil((cost * 2.5 * feeFactor) / 50) * 50,
    };
  }, [svcProviderCost]);

  // Computed analytics
  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'REJECTED');
    const validated = orders.filter((o) =>
      ['DISPATCHING', 'PROCESSING', 'COMPLETED', 'PARTIAL'].includes(o.status),
    );
    const pending = orders.filter((o) => o.status === 'PENDING_PAYMENT');
    const completed = orders.filter((o) => o.status === 'COMPLETED');
    const totalRevenue = validated.reduce((s, o) => s + o.amountFcfa, 0);
    const pendingRevenue = pending.reduce((s, o) => s + o.amountFcfa, 0);
    const completionRate =
      validated.length > 0 ? Math.round((completed.length / validated.length) * 100) : 100;

    const byPlatform = PLATFORMS.map((p) => {
      const list = activeOrders.filter((o) => o.platform === p);
      return {
        platform: p,
        count: list.length,
        revenue: list.reduce((s, o) => s + o.amountFcfa, 0),
      };
    });

    return {
      totalOrders: orders.length,
      pendingCount: pending.length,
      processingCount: orders.filter((o) => o.status === 'PROCESSING').length,
      completedCount: completed.length,
      totalRevenue,
      pendingRevenue,
      completionRate,
      byPlatform,
      omCount: activeOrders.filter((o) => o.paymentMethod === 'ORANGE_MONEY').length,
      momoCount: activeOrders.filter((o) => o.paymentMethod === 'MTN_MOMO').length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'ALL' && o.paymentMethod !== paymentFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.transactionRef.toLowerCase().includes(q) ||
          (o.customerWhatsapp || '').toLowerCase().includes(q) ||
          o.serviceName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, paymentFilter, orderSearch]);

  if (statusLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#F97316]" />
      </div>
    );
  }

  // Pure Password Login Gate (NO Gmail / Google Sign-In)
  if (!sessionToken) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-6 bg-zinc-50">
        <form
          onSubmit={handleAuthSubmit}
          className="max-w-md w-full bg-white border border-zinc-200 rounded-xl p-8 space-y-5"
        >
          <div className="w-11 h-11 rounded-lg bg-[#09090B] text-[#FACC15] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#09090B]">
              {hasConfiguredPasscode
                ? 'Accès Administration CardSocial'
                : 'Définir le mot de passe Admin'}
            </h1>
            <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
              {hasConfiguredPasscode
                ? usesEnvPasscode
                  ? 'Saisissez le mot de passe défini dans votre variable d’environnement ADMIN_PASSWORD.'
                  : 'Saisissez votre mot de passe administrateur pour accéder aux commandes, tarifs et API SMM.'
                : 'Aucune variable ADMIN_PASSWORD détectée : définissez un mot de passe initial (ou configurez ADMIN_PASSWORD dans vos variables d’environnement).'}
            </p>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold text-[#09090B] mb-1.5">
              Mot de passe administrateur
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={6}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Entrez le mot de passe"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>

          {!hasConfiguredPasscode && (
            <div>
              <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Confirmer le mot de passe
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                required
                minLength={6}
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                placeholder="Répétez le mot de passe"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-[#F97316]"
              />
            </div>
          )}

          {authError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full py-3 px-4 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#F97316] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {authSubmitting
              ? 'Vérification...'
              : hasConfiguredPasscode
                ? 'Ouvrir l’espace admin'
                : 'Enregistrer et accéder'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="bg-zinc-50 min-h-screen">
      {/* Sub-Header */}
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500">
              Console Admin · Mode API :{' '}
              <strong className="text-[#09090B]">
                {settings.smmMockMode ? 'Mock Simulation (SMM_MOCK_MODE=true)' : 'Production /api/v2'}
              </strong>
            </p>
            <h1 className="font-display text-2xl font-bold text-[#09090B] mt-0.5">
              Pilotage CardSocial
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void runCronSync(false)}
              disabled={syncingCron}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-[#09090B] text-xs font-semibold hover:bg-zinc-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingCron ? 'animate-spin' : ''}`} />
              Synchroniser Cron SMM
            </button>

            <button
              type="button"
              onClick={() => {
                void fetch('/api/admin/logout', { method: 'POST' });
                setSessionToken('');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Verrouiller
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'orders', label: `Commandes (${orders.length})`, icon: CheckCircle2 },
              { id: 'services', label: `Services & Tarifs FCFA (${services.length})`, icon: Layers },
              { id: 'analytics', label: 'Analytique & Performance', icon: BarChart3 },
              { id: 'settings', label: 'Paramètres OM / MoMo & API', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#F97316] text-[#09090B]'
                    : 'border-transparent text-zinc-500 hover:text-[#09090B]'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {actionBanner && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 text-sm font-medium ${
              actionBanner.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <span>{actionBanner.text}</span>
            <button type="button" onClick={() => setActionBanner(null)} className="p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {dataLoading && (
          <div className="p-8 bg-white border border-zinc-200 rounded-xl text-center text-sm text-zinc-500">
            Chargement des données...
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Rechercher CS-…, réf. SMS, WhatsApp..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 text-sm focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
                  {(
                    [
                      { id: 'ALL', label: 'Toutes' },
                      { id: 'PENDING_PAYMENT', label: 'À vérifier' },
                      { id: 'PROCESSING', label: 'En cours' },
                      { id: 'COMPLETED', label: 'Terminées' },
                      { id: 'REJECTED', label: 'Rejetées' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === st.id
                          ? 'bg-[#09090B] text-white'
                          : 'text-zinc-600 hover:text-[#09090B]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <select
                  value={paymentFilter}
                  onChange={(e) =>
                    setPaymentFilter(e.target.value as 'ALL' | 'ORANGE_MONEY' | 'MTN_MOMO')
                  }
                  className="px-3 py-2 rounded-lg border border-zinc-200 bg-white text-xs font-semibold"
                >
                  <option value="ALL">Tous paiements</option>
                  <option value="ORANGE_MONEY">Orange Money</option>
                  <option value="MTN_MOMO">MTN MoMo</option>
                </select>
              </div>
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                      <th className="py-3 px-4">Commande & Date</th>
                      <th className="py-3 px-4">Service & Cible</th>
                      <th className="py-3 px-4 text-right">Montant</th>
                      <th className="py-3 px-4">Réf. SMS & Reçu</th>
                      <th className="py-3 px-4">Statut API</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-xs sm:text-sm">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-zinc-500">
                          Aucune commande pour ce filtre.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => {
                        const busy = dispatchingNum === order.orderNumber;
                        return (
                          <tr key={order.id} className="hover:bg-zinc-50/70">
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <p className="font-mono font-bold text-[#09090B]">
                                {order.orderNumber}
                              </p>
                              <p className="text-xs text-zinc-500">
                                {formatDateFr(order.createdAt)}
                              </p>
                            </td>

                            <td className="py-3.5 px-4 max-w-xs">
                              <div className="flex items-center gap-1.5 font-semibold text-[#09090B]">
                                <PlatformIcon platform={order.platform} className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{order.serviceName}</span>
                              </div>
                              <p className="text-xs text-zinc-500 font-mono tabular-nums">
                                Qté : {order.quantity.toLocaleString('fr-FR')} · Reste :{' '}
                                {(order.remains ?? 0).toLocaleString('fr-FR')}
                              </p>
                              <a
                                href={order.targetLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-[#F97316] hover:underline truncate block"
                              >
                                {order.targetLink}
                              </a>
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <p className="font-mono tabular-nums font-bold text-[#09090B]">
                                {formatFcfa(order.amountFcfa)}
                              </p>
                              <p className="text-xs text-zinc-500">
                                {order.paymentMethod === 'ORANGE_MONEY'
                                  ? 'Orange Money'
                                  : 'MTN MoMo'}
                              </p>
                            </td>

                            <td className="py-3.5 px-4">
                              <p className="font-mono text-xs font-semibold text-[#09090B]">
                                {order.transactionRef}
                              </p>
                              <div className="flex items-center gap-3 mt-1">
                                <button
                                  type="button"
                                  onClick={() => setProofModalOrder(order)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F97316] hover:underline cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Voir reçu
                                </button>
                                {order.customerWhatsapp && (
                                  <a
                                    href={buildWhatsAppUrl(
                                      order.customerWhatsapp,
                                      `Bonjour, concernant votre commande CardSocial ${order.orderNumber} (${order.serviceName}) :`,
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs text-zinc-600 hover:text-[#09090B]"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    {order.customerWhatsapp}
                                  </a>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${STATUS_META[order.status].colorClass}`}
                              >
                                {STATUS_META[order.status].shortLabel}
                              </span>
                              {order.externalOrderId && (
                                <p className="font-mono text-[11px] text-zinc-500 mt-1">
                                  API #{order.externalOrderId} · {order.progressPercent}%
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {order.status === 'PENDING_PAYMENT' || order.status === 'FAILED' ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleDispatchOrder(order.orderNumber)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F97316] text-white text-xs font-semibold hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
                                  >
                                    {busy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Zap className="w-3.5 h-3.5" />
                                    )}
                                    Valider & Lancer l’API
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleRejectOrder(order.orderNumber)}
                                    title="Rejeter le paiement"
                                    className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600 cursor-pointer"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-zinc-400">Traitée</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SERVICES & MARGIN CALCULATOR */}
        {activeTab === 'services' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#09090B]">
                  Définir vos services, gammes & prix / 1 000 en FCFA
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Toute modification s’applique immédiatement sur les pages Tarifs et Commander.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewService}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F97316] text-white text-xs font-semibold hover:bg-orange-600 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Nouveau service
              </button>
            </div>

            {showServiceForm && (
              <form
                onSubmit={handleSaveService}
                className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h3 className="font-display font-bold text-lg text-[#09090B]">
                    {editingId ? 'Modifier le service' : 'Créer un service'}
                  </h3>
                  <button type="button" onClick={() => setShowServiceForm(false)} className="p-1 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Nom du service
                    </label>
                    <input
                      type="text"
                      required
                      value={svcName}
                      onChange={(e) => setSvcName(e.target.value)}
                      placeholder="Abonnés Page Facebook [Garantie 30j]"
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Plateforme
                    </label>
                    <select
                      value={svcPlatform}
                      onChange={(e) => setSvcPlatform(e.target.value as Platform)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {PLATFORM_LABELS[p]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Catégorie
                    </label>
                    <select
                      value={svcCategory}
                      onChange={(e) => setSvcCategory(e.target.value as ServiceCategory)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Gamme qualité-prix
                    </label>
                    <select
                      value={svcTier}
                      onChange={(e) => setSvcTier(e.target.value as ServiceTier)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm bg-white"
                    >
                      <option value="ECONOMIQUE">Économique (Sans garantie)</option>
                      <option value="STANDARD">Standard (Garantie 30j)</option>
                      <option value="PREMIUM">Premium (Profils réalistes + Drip-feed)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      URL API Fournisseur
                    </label>
                    <input
                      type="url"
                      required
                      value={svcProviderUrl}
                      onChange={(e) => setSvcProviderUrl(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      ID Service Fournisseur
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={svcProviderId}
                      onChange={(e) => setSvcProviderId(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Délai estimé
                    </label>
                    <input
                      type="text"
                      required
                      value={svcEstimate}
                      onChange={(e) => setSvcEstimate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Coût fournisseur / 1 000 (FCFA)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={svcProviderCost}
                      onChange={(e) => setSvcProviderCost(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#F97316] mb-1">
                      Prix de vente / 1 000 (FCFA)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={svcRateFcfa}
                      onChange={(e) => setSvcRateFcfa(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border-2 border-[#F97316] font-mono text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Quantité Min
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={svcMin}
                      onChange={(e) => setSvcMin(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Quantité Max
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={svcMax}
                      onChange={(e) => setSvcMax(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 font-mono text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="block text-xs font-semibold text-[#09090B] mb-1">
                      Description client
                    </label>
                    <input
                      type="text"
                      value={svcDescription}
                      onChange={(e) => setSvcDescription(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm"
                    />
                  </div>
                </div>

                {/* Live Margin Calculator Helper */}
                <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <Calculator className="w-4 h-4 text-[#F97316] mt-0.5 shrink-0" />
                    <div className="text-xs text-zinc-600">
                      <p className="font-semibold text-[#09090B]">
                        Calculateur de marge recommandé (inclut 3,5 % frais OM/MoMo)
                      </p>
                      <p className="mt-0.5">
                        Marge nette estimée au prix actuel :{' '}
                        <strong className="font-mono text-[#09090B]">
                          {formatFcfa(svcRateFcfa * 0.965 - svcProviderCost)}
                        </strong>{' '}
                        / 1 000
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSvcRateFcfa(marginSuggestions.x15)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-mono font-semibold hover:border-[#F97316] cursor-pointer"
                    >
                      ×1,5 : {formatFcfa(marginSuggestions.x15)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSvcRateFcfa(marginSuggestions.x20)}
                      className="px-3 py-1.5 rounded-lg border border-[#F97316] bg-orange-50 text-xs font-mono font-semibold text-[#09090B] cursor-pointer"
                    >
                      ×2,0 : {formatFcfa(marginSuggestions.x20)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSvcRateFcfa(marginSuggestions.x25)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-mono font-semibold hover:border-[#F97316] cursor-pointer"
                    >
                      ×2,5 : {formatFcfa(marginSuggestions.x25)}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={svcActive}
                      onChange={(e) => setSvcActive(e.target.checked)}
                      className="accent-[#F97316] w-4 h-4"
                    />
                    Service actif sur le site public
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowServiceForm(false)}
                      className="px-4 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-600 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={savingService}
                      className="px-5 py-2 rounded-lg bg-[#09090B] text-white text-xs font-semibold hover:bg-[#F97316] cursor-pointer"
                    >
                      {savingService ? 'Sauvegarde...' : 'Enregistrer'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                      <th className="py-3 px-4">Service & Catégorie</th>
                      <th className="py-3 px-4">Gamme</th>
                      <th className="py-3 px-4 text-right">Coût Fourn.</th>
                      <th className="py-3 px-4 text-right">Prix Vente / 1 000</th>
                      <th className="py-3 px-4">API SMM</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 text-sm">
                    {services.map((svc) => (
                      <tr key={svc.id} className="hover:bg-zinc-50/70">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 font-semibold text-[#09090B]">
                            <PlatformIcon platform={svc.platform} className="w-4 h-4" />
                            <span>{svc.name}</span>
                          </div>
                          <p className="text-xs text-zinc-500">
                            {PLATFORM_LABELS[svc.platform]} · {CATEGORY_LABELS[svc.category]} ·{' '}
                            {svc.isActive ? 'Actif' : 'Masqué'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-zinc-700 whitespace-nowrap">
                          {TIER_META[svc.tier].label}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-zinc-500">
                          {formatFcfa(svc.providerCostFcfa || 0)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#09090B]">
                          {formatFcfa(svc.ratePer1000Fcfa)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-zinc-600">
                          ID #{svc.providerServiceId}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditService(svc)}
                              className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:text-[#09090B] cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteService(svc.id)}
                              className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Chiffre d’affaires validé</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B] mt-2">
                  {formatFcfa(analytics.totalRevenue)}
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">En attente de validation</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-[#F97316] mt-2">
                  {formatFcfa(analytics.pendingRevenue)}
                </p>
                <p className="text-xs text-zinc-500 mt-1">{analytics.pendingCount} commande(s)</p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Taux de complétion SMM</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B] mt-2">
                  {analytics.completionRate} %
                </p>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <p className="text-xs text-zinc-500">Synchronisation Cron</p>
                <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B] mt-2">
                  {lastSyncLabel || 'Auto 20s'}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-lg font-bold text-[#09090B]">
                    Volume par réseau social
                  </h2>
                  <Activity className="w-5 h-5 text-[#F97316]" />
                </div>
                <div className="space-y-4">
                  {analytics.byPlatform.map((row) => {
                    const maxRev = Math.max(1, ...analytics.byPlatform.map((r) => r.revenue));
                    const pct = Math.round((row.revenue / maxRev) * 100);
                    return (
                      <div key={row.platform} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="inline-flex items-center gap-2 font-semibold">
                            <PlatformIcon platform={row.platform} className="w-4 h-4" />
                            {PLATFORM_LABELS[row.platform]}
                          </span>
                          <span className="font-mono tabular-nums text-xs text-zinc-600">
                            {row.count} cmd · <strong className="text-[#09090B]">{formatFcfa(row.revenue)}</strong>
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#09090B]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#09090B]">
                  Répartition Mobile Money
                </h2>
                <div className="p-4 rounded-xl bg-orange-50/70 border border-[#F97316]/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#F97316]">Orange Money</p>
                    <p className="text-xs text-zinc-600">{settings.omMerchantNumber}</p>
                  </div>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B]">
                    {analytics.omCount}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-yellow-50/80 border border-[#FACC15] flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#09090B]">MTN Mobile Money</p>
                    <p className="text-xs text-zinc-600">{settings.momoMerchantNumber}</p>
                  </div>
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B]">
                    {analytics.momoCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 max-w-3xl space-y-6"
          >
            <h2 className="font-display text-xl font-bold text-[#09090B]">
              Numéros marchands Mobile Money, WhatsApp & Clé API SMM
            </h2>

            <div className="grid sm:grid-cols-2 gap-5 pt-2 border-t border-zinc-200">
              <div>
                <label className="block text-xs font-semibold text-[#F97316] mb-1.5">
                  Numéro Marchand Orange Money
                </label>
                <input
                  type="text"
                  required
                  value={omNumber}
                  onChange={(e) => setOmNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  Nom du compte Orange Money
                </label>
                <input
                  type="text"
                  required
                  value={omName}
                  onChange={(e) => setOmName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  Numéro Marchand MTN MoMo
                </label>
                <input
                  type="text"
                  required
                  value={momoNumber}
                  onChange={(e) => setMomoNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  Nom du compte MTN MoMo
                </label>
                <input
                  type="text"
                  required
                  value={momoName}
                  onChange={(e) => setMomoName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200 grid sm:grid-cols-2 gap-5 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                  Numéro WhatsApp Admin (sans +)
                </label>
                <input
                  type="text"
                  required
                  value={adminWa}
                  onChange={(e) => setAdminWa(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm"
                />
              </div>
              <div>
                <a
                  href={buildWhatsAppUrl(adminWa, 'Test alerte CardSocial Admin.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] text-[#09090B] text-xs font-semibold hover:bg-yellow-300"
                >
                  <MessageCircle className="w-4 h-4" />
                  Tester le bouton wa.me
                </a>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-200">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="text-sm font-semibold text-[#09090B]">
                  Fournisseur SMM : {settings.smmMockMode ? 'mode simulation actif' : 'mode production'}
                </p>
                <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                  La clé API et le mode simulation se règlent uniquement dans les variables
                  d’environnement Vercel (<span className="font-mono">SMM_API_KEY</span>,{' '}
                  <span className="font-mono">SMM_MOCK_MODE</span>). Ils ne sont jamais stockés en base.
                  {maskedSmmKey ? ` Clé détectée : ${maskedSmmKey}.` : ' Aucune clé détectée.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                {savingSettings ? 'Sauvegarde...' : 'Enregistrer les paramètres'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Receipt Preview Modal */}
      {proofModalOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setProofModalOrder(null)}
        >
          <div
            className="bg-white rounded-xl max-w-xl w-full overflow-hidden border border-zinc-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <p className="font-mono text-sm font-bold text-[#09090B]">
                  Reçu · {proofModalOrder.orderNumber}
                </p>
                <p className="text-xs text-zinc-500">
                  Réf SMS : <strong className="font-mono text-[#09090B]">{proofModalOrder.transactionRef}</strong> ·{' '}
                  {formatFcfa(proofModalOrder.amountFcfa)}
                </p>
              </div>
              <button type="button" onClick={() => setProofModalOrder(null)} className="p-1.5 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-zinc-100 flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={proofModalOrder.receiptUrl}
                alt={`Reçu ${proofModalOrder.orderNumber}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[60vh] rounded-lg object-contain border border-zinc-200 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
