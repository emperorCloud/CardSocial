'use client';

import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, Check, DownloadCloud, ExternalLink, Loader2, LogOut, MessageCircle, Pencil, Plus, RefreshCw, Search, Trash2, X, Zap,
} from 'lucide-react';
import { CopyButton } from './CopyButton';
import { guessCategory, guessPlatform, guessTier, suggestPrice } from '@/lib/guess';
import { PlatformIcon } from './PlatformIcon';
import { TierBadge, cn } from './ui';
import {
  CATEGORIES, CATEGORY_LABELS, PLATFORMS, PLATFORM_LABELS, STATUS_META, buildWhatsAppUrl, formatDateFr, formatFcfa,
  type AdminService, type OrderRecord, type ProviderCatalogItem, type ProviderInfo, type OrderStatus, type Platform, type PublicSettings, type ServiceCategory, type ServiceTier,
} from '@/types/cardsocial';

type Tab = 'orders' | 'services' | 'providers' | 'settings';
type Auth = 'loading' | 'out' | 'in';
interface Banner { type: 'ok' | 'err'; text: string }

class ApiError extends Error {
  constructor(message: string, public status: number, public data: Record<string, unknown>) {
    super(message);
  }
}

async function api<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* corps vide */
  }
  if (!res.ok) throw new ApiError(typeof data.error === 'string' ? data.error : `Erreur ${res.status}`, res.status, data);
  return data as T;
}

const nf = new Intl.NumberFormat('fr-FR');
const TIERS: ServiceTier[] = ['ECONOMIQUE', 'STANDARD', 'PREMIUM'];
const FILTERS: Array<{ id: 'ALL' | 'TODO' | OrderStatus; label: string }> = [
  { id: 'TODO', label: 'À traiter' },
  { id: 'PROCESSING', label: 'En cours' },
  { id: 'COMPLETED', label: 'Terminées' },
  { id: 'FAILED', label: 'Erreurs' },
  { id: 'REJECTED', label: 'Rejetées' },
  { id: 'ALL', label: 'Toutes' },
];

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className={cn('max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-850 shadow-2xl sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-xl')}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/8 bg-ink-850/95 px-6 py-4 backdrop-blur">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function AdminApp() {
  const [auth, setAuth] = useState<Auth>('loading');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [editingProvider, setEditingProvider] = useState<(Partial<ProviderInfo> & { apiKey?: string }) | null>(null);
  const [savingProvider, setSavingProvider] = useState(false);
  const [testing, setTesting] = useState('');
  const [importFor, setImportFor] = useState<ProviderInfo | null>(null);
  const [importQuery, setImportQuery] = useState('');
  const [importItems, setImportItems] = useState<ProviderCatalogItem[]>([]);
  const [importRate, setImportRate] = useState(1);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);

  const [filter, setFilter] = useState<'ALL' | 'TODO' | OrderStatus>('TODO');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState('');

  const [editing, setEditing] = useState<Partial<AdminService> | null>(null);
  const [savingService, setSavingService] = useState(false);
  const [settingsForm, setSettingsForm] = useState({ omMerchantNumber: '', omMerchantName: '', momoMerchantNumber: '', momoMerchantName: '', adminWhatsapp: '' });
  const [savingSettings, setSavingSettings] = useState(false);

  const flash = useCallback((type: Banner['type'], text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner((b) => (b?.text === text ? null : b)), 6000);
  }, []);

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    try {
      const d = await api<{ orders: OrderRecord[]; services: AdminService[]; settings: PublicSettings; providers: ProviderInfo[] }>('/api/admin/dashboard');
      setOrders(d.orders);
      setServices(d.services);
      setSettings(d.settings);
      setProviders(d.providers);
      setSettingsForm({
        omMerchantNumber: d.settings.omMerchantNumber, omMerchantName: d.settings.omMerchantName,
        momoMerchantNumber: d.settings.momoMerchantNumber, momoMerchantName: d.settings.momoMerchantName,
        adminWhatsapp: d.settings.adminWhatsapp,
      });
      setAuth('in');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setAuth('out');
      else flash('err', err instanceof Error ? err.message : 'Chargement impossible.');
    } finally {
      setRefreshing(false);
    }
  }, [flash]);

  useEffect(() => {
    api<{ sessionValid?: boolean }>('/api/admin/auth-status')
      .then((d) => (d.sessionValid ? loadDashboard() : setAuth('out')))
      .catch(() => setAuth('out'));
  }, [loadDashboard]);

  const hasRunning = orders.some((o) => o.status === 'PROCESSING');
  useEffect(() => {
    if (auth !== 'in' || !hasRunning) return;
    const id = window.setInterval(() => {
      api<{ orders?: OrderRecord[] }>('/api/cron/sync-orders', { method: 'POST' })
        .then((d) => d.orders && setOrders(d.orders))
        .catch(() => undefined);
    }, 25000);
    return () => window.clearInterval(id);
  }, [auth, hasRunning]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ passcode: password }) });
      setPassword('');
      await loadDashboard();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Connexion impossible.');
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = async () => {
    await api('/api/admin/logout', { method: 'POST' }).catch(() => undefined);
    setAuth('out');
    setOrders([]);
  };

  const syncNow = async () => {
    setRefreshing(true);
    try {
      const d = await api<{ orders?: OrderRecord[]; updatedCount?: number }>('/api/cron/sync-orders', { method: 'POST' });
      if (d.orders) setOrders(d.orders);
      flash('ok', `Synchronisation terminée (${d.updatedCount ?? 0} mise(s) à jour).`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Synchronisation impossible.');
    } finally {
      setRefreshing(false);
    }
  };

  const replaceOrder = (o: OrderRecord) => {
    setOrders((prev) => prev.map((x) => (x.orderNumber === o.orderNumber ? o : x)));
    setSelected((s) => (s && s.orderNumber === o.orderNumber ? o : s));
  };

  const dispatchOrder = async (o: OrderRecord) => {
    setBusy(o.orderNumber);
    try {
      const d = await api<{ order: OrderRecord; mode: string }>('/api/smm/dispatch', { method: 'POST', body: JSON.stringify({ orderNumber: o.orderNumber }) });
      replaceOrder(d.order);
      flash('ok', `Commande ${o.orderNumber} transmise au fournisseur (${d.mode}).`);
    } catch (err) {
      const order = err instanceof ApiError ? (err.data.order as OrderRecord | undefined) : undefined;
      if (order) replaceOrder(order);
      flash('err', err instanceof Error ? err.message : 'Échec de l’envoi.');
      if (err instanceof ApiError && err.status === 409) void loadDashboard();
    } finally {
      setBusy('');
    }
  };

  const rejectOrder = async (o: OrderRecord) => {
    setBusy(o.orderNumber);
    try {
      const d = await api<{ order: OrderRecord }>(`/api/admin/orders/${encodeURIComponent(o.orderNumber)}/reject`, {
        method: 'POST',
        body: JSON.stringify({ adminNote: rejectReason.trim() || 'Paiement non confirmé' }),
      });
      replaceOrder(d.order);
      setRejectReason('');
      flash('ok', `Commande ${o.orderNumber} rejetée.`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Rejet impossible.');
      if (err instanceof ApiError && err.status === 409) void loadDashboard();
    } finally {
      setBusy('');
    }
  };

  const saveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingService(true);
    try {
      const d = await api<{ services: AdminService[] }>('/api/admin/services', { method: 'POST', body: JSON.stringify(editing) });
      setServices(d.services);
      setEditing(null);
      flash('ok', 'Service enregistré.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setSavingService(false);
    }
  };

  const deleteService = async (s: AdminService) => {
    if (!window.confirm(`Supprimer « ${s.name} » ?`)) return;
    try {
      const d = await api<{ services: AdminService[] }>(`/api/admin/services/${encodeURIComponent(s.id)}`, { method: 'DELETE' });
      setServices(d.services);
      flash('ok', 'Service supprimé.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  const toggleService = async (s: AdminService) => {
    try {
      const d = await api<{ services: AdminService[] }>('/api/admin/services', { method: 'POST', body: JSON.stringify({ ...s, isActive: !s.isActive }) });
      setServices(d.services);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Modification impossible.');
    }
  };

  const saveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProvider) return;
    setSavingProvider(true);
    try {
      const d = await api<{ providers: ProviderInfo[] }>('/api/admin/providers', { method: 'POST', body: JSON.stringify(editingProvider) });
      setProviders(d.providers);
      setEditingProvider(null);
      flash('ok', 'Fournisseur enregistré.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setSavingProvider(false);
    }
  };

  const deleteProvider = async (p: ProviderInfo) => {
    if (!window.confirm(`Supprimer le fournisseur « ${p.name} » ?`)) return;
    try {
      const d = await api<{ providers: ProviderInfo[] }>(`/api/admin/providers/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
      setProviders(d.providers);
      flash('ok', 'Fournisseur supprimé.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Suppression impossible.');
    }
  };

  const testProvider = async (p: ProviderInfo) => {
    setTesting(p.id);
    try {
      const d = await api<{ ok: boolean; balance: number; currency: string }>(`/api/admin/providers/${encodeURIComponent(p.id)}/test`, { method: 'POST' });
      flash('ok', `${p.name} : connexion OK — solde ${nf.format(d.balance)} ${d.currency || ''}`.trim());
    } catch (err) {
      flash('err', `${p.name} : ${err instanceof Error ? err.message : 'connexion impossible.'}`);
    } finally {
      setTesting('');
    }
  };

  const searchCatalog = async (p: ProviderInfo, q: string) => {
    setImportLoading(true);
    setImportError('');
    try {
      const d = await api<{ items: ProviderCatalogItem[]; fcfaPerUnit: number }>(`/api/admin/providers/${encodeURIComponent(p.id)}/services?q=${encodeURIComponent(q)}`);
      setImportItems(d.items);
      setImportRate(d.fcfaPerUnit);
    } catch (err) {
      setImportItems([]);
      setImportError(err instanceof Error ? err.message : 'Catalogue indisponible.');
    } finally {
      setImportLoading(false);
    }
  };

  const openImport = (p: ProviderInfo) => {
    setImportFor(p);
    setImportQuery('');
    setImportItems([]);
    setImportError('');
    void searchCatalog(p, '');
  };

  const useCatalogItem = (item: ProviderCatalogItem) => {
    if (!importFor) return;
    const text = `${item.name} ${item.category}`;
    const cost = Math.round(item.rate * importRate);
    setEditing({
      name: item.name.slice(0, 80),
      platform: guessPlatform(text) ?? 'TIKTOK',
      category: guessCategory(text),
      tier: guessTier(text, item.refill),
      description: item.category.slice(0, 200),
      providerId: importFor.id,
      providerServiceId: item.id,
      providerCostFcfa: cost,
      ratePer1000Fcfa: suggestPrice(cost),
      minQuantity: item.min,
      maxQuantity: item.max,
      deliveryEstimate: 'Variable',
      isActive: true,
    });
    setImportFor(null);
    setTab('services');
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const d = await api<{ settings: PublicSettings }>('/api/admin/settings', { method: 'POST', body: JSON.stringify(settingsForm) });
      setSettings(d.settings);
      flash('ok', 'Réglages enregistrés.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Enregistrement impossible.');
    } finally {
      setSavingSettings(false);
    }
  };

  const stats = useMemo(() => {
    const count = (...st: OrderStatus[]) => orders.filter((o) => st.includes(o.status)).length;
    const revenue = orders.filter((o) => ['DISPATCHING', 'PROCESSING', 'COMPLETED', 'PARTIAL'].includes(o.status)).reduce((s, o) => s + o.amountFcfa, 0);
    return { todo: count('PENDING_PAYMENT'), running: count('DISPATCHING', 'PROCESSING'), done: count('COMPLETED', 'PARTIAL'), failed: count('FAILED'), revenue };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const q = search.trim().toUpperCase();
    return orders.filter((o) => {
      const matchFilter =
        filter === 'ALL' ? true : filter === 'TODO' ? o.status === 'PENDING_PAYMENT' || o.status === 'FAILED' : o.status === filter;
      const matchSearch = !q || o.orderNumber.includes(q) || o.transactionRef.toUpperCase().includes(q) || (o.customerWhatsapp ?? '').includes(q);
      return matchFilter && matchSearch;
    });
  }, [orders, filter, search]);

  // ───────────── États d'authentification ─────────────
  if (auth === 'loading') {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-400" />
      </div>
    );
  }

  if (auth === 'out') {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden p-6">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-brand-500/15 blur-[130px]" aria-hidden="true" />
        <form onSubmit={login} className="card relative w-full max-w-sm p-8">
          <Image src="/brand/logo.png" alt="CardSocial" width={150} height={42} className="mx-auto h-10 w-auto" priority />
          <h1 className="mt-8 text-center text-xl font-bold text-white">Espace privé</h1>
          <label htmlFor="pwd" className="label mt-6">Mot de passe</label>
          <input id="pwd" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoFocus />
          {loginError && (
            <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" /> {loginError}
            </p>
          )}
          <button type="submit" disabled={loggingIn || !password} className="btn btn-primary mt-6 w-full">
            {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Se connecter'}
          </button>
        </form>
      </div>
    );
  }

  // ───────────── Tableau de bord ─────────────
  const orderActions = (o: OrderRecord) => o.status === 'PENDING_PAYMENT' || o.status === 'FAILED';

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-ink-950/85 backdrop-blur-xl">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image src="/brand/mark.png" alt="" width={36} height={36} className="h-9 w-9" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">Administration</p>
              <p className="text-[11px] text-zinc-500">
                Fournisseur : {settings?.smmMockMode ? <span className="text-amber-300">simulation</span> : <span className="text-emerald-300">production</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void syncNow()} disabled={refreshing} className="btn btn-ghost btn-sm" aria-label="Synchroniser">
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} /> <span className="hidden sm:inline">Synchroniser</span>
            </button>
            <button type="button" onClick={() => void logout()} className="btn btn-ghost btn-sm" aria-label="Se déconnecter">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Quitter</span>
            </button>
          </div>
        </div>
        <nav className="container-x flex gap-1 pb-2" aria-label="Sections">
          {(
            [['orders', 'Commandes'], ['services', 'Services'], ['providers', 'Fournisseurs'], ['settings', 'Réglages']] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn('rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer', tab === id ? 'bg-white/10 text-white' : 'text-zinc-500 hover:text-white')}
            >
              {label}
              {id === 'orders' && stats.todo > 0 && (
                <span className="ml-2 rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-ink-950">{stats.todo}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="container-x py-8">
        {banner && (
          <div role="status" className={cn('mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm', banner.type === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200')}>
            {banner.type === 'ok' ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <p className="flex-1">{banner.text}</p>
            <button type="button" onClick={() => setBanner(null)} aria-label="Fermer" className="cursor-pointer"><X className="h-4 w-4" /></button>
          </div>
        )}

        {/* ───────── Commandes ───────── */}
        {tab === 'orders' && (
          <div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { l: 'À vérifier', v: String(stats.todo), c: 'text-amber-300' },
                { l: 'En cours', v: String(stats.running), c: 'text-orange-300' },
                { l: 'Terminées', v: String(stats.done), c: 'text-emerald-300' },
                { l: 'Encaissé (validé)', v: formatFcfa(stats.revenue), c: 'text-white' },
              ].map((s) => (
                <div key={s.l} className="card p-5">
                  <p className="text-xs text-zinc-500">{s.l}</p>
                  <p className={cn('mt-2 font-display text-2xl font-extrabold', s.c)}>{s.v}</p>
                </div>
              ))}
            </div>
            {stats.failed > 0 && (
              <p className="mt-3 text-sm text-red-300">{stats.failed} commande(s) en erreur fournisseur : vérifiez-les dans « À traiter ».</p>
            )}

            <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" onClick={() => setFilter(f.id)}
                    className={cn('rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer', filter === f.id ? 'border-brand-500/60 bg-brand-500/15 text-white' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white')}>
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative lg:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Code, référence, WhatsApp…" className="input py-2.5 pl-10 text-sm" />
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <p className="card mt-6 p-10 text-center text-zinc-400">Aucune commande dans cette vue.</p>
            ) : (
              <ul className="mt-6 space-y-3">
                {visibleOrders.map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => { setSelected(o); setRejectReason(''); }} className="card card-hover flex w-full flex-wrap items-center gap-x-6 gap-y-3 p-4 text-left cursor-pointer sm:p-5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-brand-400">
                        <PlatformIcon platform={o.platform} className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-sm font-bold text-white">{o.orderNumber}</span>
                        <span className="block truncate text-sm text-zinc-400">{o.serviceName} · {nf.format(o.quantity)}</span>
                      </span>
                      <span className="text-right">
                        <span className="block font-display text-lg font-extrabold text-white">{formatFcfa(o.amountFcfa)}</span>
                        <span className="block text-xs text-zinc-500">{formatDateFr(o.createdAt)}</span>
                      </span>
                      <span className={cn('rounded-full border px-3 py-1 text-[11px] font-bold', STATUS_META[o.status].colorClass)}>{STATUS_META[o.status].shortLabel}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* ───────── Services ───────── */}
        {tab === 'services' && (
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Catalogue ({services.length})</h2>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing({ platform: 'TIKTOK', category: 'FOLLOWERS', tier: 'STANDARD', providerId: providers.find((p) => p.isActive)?.id ?? null, providerServiceId: 0, providerCostFcfa: 0, ratePer1000Fcfa: 0, minQuantity: 100, maxQuantity: 10000, deliveryEstimate: '1 à 4 heures', description: '', isActive: true })}>
                <Plus className="h-4 w-4" /> Nouveau service
              </button>
            </div>
            <ul className="mt-6 space-y-3">
              {services.map((s) => {
                const margin = s.ratePer1000Fcfa - s.providerCostFcfa;
                return (
                  <li key={s.id} className={cn('card flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5', !s.isActive && 'opacity-55')}>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-brand-400"><PlatformIcon platform={s.platform} className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{s.name}</span>
                        <TierBadge tier={s.tier} />
                      </span>
                      <span className="block text-xs text-zinc-500">
                        {PLATFORM_LABELS[s.platform]} · {CATEGORY_LABELS[s.category]} · {providers.find((p) => p.id === s.providerId)?.name ?? 'aucun fournisseur'} #{s.providerServiceId} · {nf.format(s.minQuantity)}–{nf.format(s.maxQuantity)}
                      </span>
                    </span>
                    <span className="text-right text-sm">
                      <span className="block font-bold text-white">{formatFcfa(s.ratePer1000Fcfa)} / 1 000</span>
                      <span className={cn('block text-xs', margin > 0 ? 'text-emerald-300' : 'text-red-300')}>
                        {s.providerCostFcfa > 0 ? `marge ${formatFcfa(margin)}` : 'coût non renseigné'}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <button type="button" onClick={() => void toggleService(s)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer', s.isActive ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-white/10 bg-white/5 text-zinc-400')}>
                        {s.isActive ? 'Actif' : 'Inactif'}
                      </button>
                      <button type="button" onClick={() => setEditing(s)} aria-label={`Modifier ${s.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 cursor-pointer"><Pencil className="h-4 w-4" /></button>
                      <button type="button" onClick={() => void deleteService(s)} aria-label={`Supprimer ${s.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* ───────── Fournisseurs ───────── */}
        {tab === 'providers' && (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">Fournisseurs SMM ({providers.length})</h2>
                <p className="mt-1 text-sm text-zinc-500">Chaque service est rattaché à un fournisseur. Les clés API sont chiffrées en base.</p>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditingProvider({ name: '', apiUrl: 'https://', apiKey: '', fcfaPerUnit: 600, isActive: true })}>
                <Plus className="h-4 w-4" /> Ajouter
              </button>
            </div>
            {providers.length === 0 ? (
              <p className="card mt-6 p-10 text-center text-zinc-400">Aucun fournisseur. Ajoutez le panneau SMM chez qui vous achetez (URL d’API + clé).</p>
            ) : (
              <ul className="mt-6 space-y-3">
                {providers.map((p) => {
                  const count = services.filter((s) => s.providerId === p.id).length;
                  return (
                    <li key={p.id} className={cn('card flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:p-5', !p.isActive && 'opacity-55')}>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-400"><Zap className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-white">{p.name} {!p.isActive && <span className="text-xs text-zinc-500">(désactivé)</span>}</span>
                        <span className="block truncate text-xs text-zinc-500">{p.apiUrl} · clé {p.maskedKey} · 1 unité = {nf.format(p.fcfaPerUnit)} FCFA · {count} service(s)</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => void testProvider(p)} disabled={testing === p.id} className="btn btn-ghost btn-sm">
                          {testing === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Tester / solde
                        </button>
                        <button type="button" onClick={() => openImport(p)} className="btn btn-ghost btn-sm"><DownloadCloud className="h-4 w-4" /> Importer des services</button>
                        <button type="button" onClick={() => setEditingProvider({ ...p, apiKey: '' })} aria-label={`Modifier ${p.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 cursor-pointer"><Pencil className="h-4 w-4" /></button>
                        <button type="button" onClick={() => void deleteProvider(p)} aria-label={`Supprimer ${p.name}`} className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/10 text-red-300 hover:bg-red-500/20 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* ───────── Réglages ───────── */}
        {tab === 'settings' && settings && (
          <form onSubmit={saveSettings} className="mx-auto max-w-2xl space-y-6">
            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-white">Comptes de paiement</h2>
              <p className="mt-1 text-sm text-zinc-400">Affichés aux clients au moment de payer.</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {([
                  ['omMerchantNumber', 'Orange Money — numéro'], ['omMerchantName', 'Orange Money — bénéficiaire'],
                  ['momoMerchantNumber', 'MTN MoMo — numéro'], ['momoMerchantName', 'MTN MoMo — bénéficiaire'],
                ] as const).map(([k, l]) => (
                  <div key={k}>
                    <label htmlFor={k} className="label">{l}</label>
                    <input id={k} value={settingsForm[k]} onChange={(e) => setSettingsForm((f) => ({ ...f, [k]: e.target.value }))} className="input" />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <label htmlFor="adminWhatsapp" className="label">WhatsApp support (format international sans +)</label>
                  <input id="adminWhatsapp" value={settingsForm.adminWhatsapp} onChange={(e) => setSettingsForm((f) => ({ ...f, adminWhatsapp: e.target.value }))} className="input" placeholder="2376XXXXXXXX" />
                </div>
              </div>
            </div>

            <div className="card p-6 sm:p-8">
              <h2 className="text-lg font-bold text-white">Mode d’envoi</h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Mode actuel : <strong className="text-white">{settings.smmMockMode ? 'simulation (aucune commande réelle)' : 'production'}</strong>.
                Les fournisseurs et leurs clés se gèrent dans l’onglet « Fournisseurs ». Le mode simulation se règle via la variable
                <span className="font-mono"> SMM_MOCK_MODE</span> et est refusé en production.
              </p>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingSettings} className="btn btn-primary">
                {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
              </button>
            </div>
          </form>
        )}
      </main>

      {/* ───────── Détail commande ───────── */}
      {selected && (
        <Modal title={`Commande ${selected.orderNumber}`} onClose={() => setSelected(null)} wide>
          <div className="grid gap-6 md:grid-cols-[1fr_280px]">
            <div className="space-y-5">
              <span className={cn('inline-flex rounded-full border px-3 py-1 text-xs font-bold', STATUS_META[selected.status].colorClass)}>{STATUS_META[selected.status].label}</span>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div><dt className="text-zinc-500">Service</dt><dd className="mt-1 font-semibold text-white">{selected.serviceName}</dd></div>
                <div><dt className="text-zinc-500">Quantité</dt><dd className="mt-1 font-semibold text-white">{nf.format(selected.quantity)}</dd></div>
                <div><dt className="text-zinc-500">Montant attendu</dt><dd className="mt-1 font-display text-lg font-extrabold text-gradient">{formatFcfa(selected.amountFcfa)}</dd></div>
                <div><dt className="text-zinc-500">Moyen</dt><dd className="mt-1 font-semibold text-white">{selected.paymentMethod === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN MoMo'}</dd></div>
                <div className="sm:col-span-2">
                  <dt className="text-zinc-500">Référence SMS</dt>
                  <dd className="mt-1 flex items-center gap-2 font-mono font-semibold text-white">{selected.transactionRef} <CopyButton value={selected.transactionRef} /></dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-zinc-500">Lien cible</dt>
                  <dd className="mt-1 break-all">
                    <a href={selected.targetLink} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 font-medium text-brand-300 hover:underline">
                      {selected.targetLink} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </dd>
                </div>
                {selected.customerWhatsapp && (
                  <div className="sm:col-span-2">
                    <dt className="text-zinc-500">WhatsApp client</dt>
                    <dd className="mt-1">
                      <a href={buildWhatsAppUrl(selected.customerWhatsapp, `Bonjour, à propos de votre commande ${selected.orderNumber} sur CardSocial.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:underline">
                        <MessageCircle className="h-4 w-4" /> {selected.customerWhatsapp}
                      </a>
                    </dd>
                  </div>
                )}
                {selected.externalOrderId && <div><dt className="text-zinc-500">ID fournisseur</dt><dd className="mt-1 font-mono text-white">{selected.externalOrderId}</dd></div>}
                {(selected.status === 'PROCESSING' || selected.status === 'COMPLETED' || selected.status === 'PARTIAL') && (
                  <div><dt className="text-zinc-500">Progression</dt><dd className="mt-1 font-semibold text-white">{selected.progressPercent}%</dd></div>
                )}
                <div><dt className="text-zinc-500">Créée le</dt><dd className="mt-1 text-white">{formatDateFr(selected.createdAt)}</dd></div>
                <div><dt className="text-zinc-500">Mise à jour</dt><dd className="mt-1 text-white">{formatDateFr(selected.updatedAt)}</dd></div>
              </dl>
              {selected.adminNote && <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm text-zinc-300">{selected.adminNote}</p>}
            </div>

            <div>
              <p className="label">Capture de paiement</p>
              <a href={selected.receiptUrl} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.receiptUrl} alt="Capture de paiement du client" className="max-h-96 w-full object-contain" />
              </a>
              <p className="hint">Cliquez pour agrandir. Vérifiez montant, numéro et référence.</p>
            </div>
          </div>

          {orderActions(selected) && (
            <div className="mt-8 border-t border-white/8 pt-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button type="button" disabled={busy === selected.orderNumber} onClick={() => void dispatchOrder(selected)} className="btn btn-primary flex-1">
                  {busy === selected.orderNumber ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {selected.status === 'FAILED' ? 'Relancer l’envoi' : 'Valider le paiement & envoyer'}
                </button>
              </div>
              <div className="mt-5">
                <label htmlFor="reject" className="label">Rejeter (message visible par le client)</label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input id="reject" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Ex. Référence SMS introuvable" className="input" maxLength={300} />
                  <button type="button" disabled={busy === selected.orderNumber} onClick={() => void rejectOrder(selected)} className="btn btn-danger sm:w-auto">Rejeter</button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* ───────── Formulaire fournisseur ───────── */}
      {editingProvider && (
        <Modal title={editingProvider.id ? 'Modifier le fournisseur' : 'Nouveau fournisseur'} onClose={() => setEditingProvider(null)}>
          <form onSubmit={saveProvider} className="space-y-5">
            <div>
              <label htmlFor="p-name" className="label">Nom</label>
              <input id="p-name" required value={editingProvider.name ?? ''} onChange={(e) => setEditingProvider({ ...editingProvider, name: e.target.value })} className="input" placeholder="SMMFollows" />
            </div>
            <div>
              <label htmlFor="p-url" className="label">URL de l’API</label>
              <input id="p-url" type="url" required value={editingProvider.apiUrl ?? ''} onChange={(e) => setEditingProvider({ ...editingProvider, apiUrl: e.target.value })} className="input" placeholder="https://smmfollows.com/api/v2" />
              <p className="hint">Visible dans la page « API » de votre compte chez le fournisseur.</p>
            </div>
            <div>
              <label htmlFor="p-key" className="label">Clé API {editingProvider.id && <span className="font-normal text-zinc-500">(laisser vide pour conserver)</span>}</label>
              <input id="p-key" type="password" autoComplete="off" required={!editingProvider.id} value={editingProvider.apiKey ?? ''} onChange={(e) => setEditingProvider({ ...editingProvider, apiKey: e.target.value })} className="input font-mono" />
            </div>
            <div>
              <label htmlFor="p-rate" className="label">Valeur d’1 unité de sa devise en FCFA</label>
              <input id="p-rate" type="number" required min={0.0001} step="any" value={editingProvider.fcfaPerUnit ?? ''} onChange={(e) => setEditingProvider({ ...editingProvider, fcfaPerUnit: Number(e.target.value) })} className="input" />
              <p className="hint">Ex. 600 si le panneau facture en USD, 1 s’il facture déjà en FCFA. Sert à calculer vos coûts à l’import.</p>
            </div>
            <label className="flex items-center gap-3 text-sm text-zinc-300">
              <input type="checkbox" checked={editingProvider.isActive !== false} onChange={(e) => setEditingProvider({ ...editingProvider, isActive: e.target.checked })} className="h-4 w-4 accent-orange-500" />
              Fournisseur actif
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setEditingProvider(null)} className="btn btn-ghost">Annuler</button>
              <button type="submit" disabled={savingProvider} className="btn btn-primary">{savingProvider ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* ───────── Import du catalogue fournisseur ───────── */}
      {importFor && (
        <Modal title={`Catalogue — ${importFor.name}`} onClose={() => setImportFor(null)} wide>
          <form
            onSubmit={(e) => { e.preventDefault(); void searchCatalog(importFor, importQuery); }}
            className="flex gap-3"
          >
            <input value={importQuery} onChange={(e) => setImportQuery(e.target.value)} placeholder="Rechercher : tiktok followers, instagram likes…" className="input" autoFocus />
            <button type="submit" disabled={importLoading} className="btn btn-primary">{importLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}</button>
          </form>
          <p className="hint">Coût converti en FCFA avec 1 unité = {nf.format(importRate)} FCFA. Prix de vente suggéré : coût + 80 % (modifiable ensuite).</p>
          {importError && <p role="alert" className="mt-4 text-sm text-red-300">{importError}</p>}
          <ul className="mt-5 space-y-2">
            {importItems.map((it) => {
              const cost = Math.round(it.rate * importRate);
              return (
                <li key={it.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/8 bg-ink-900/60 p-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-white">#{it.id} · {it.name}</span>
                    <span className="block truncate text-xs text-zinc-500">{it.category} · {nf.format(it.min)}–{nf.format(it.max)}{it.refill ? ' · refill' : ''}</span>
                  </span>
                  <span className="text-right text-xs">
                    <span className="block font-semibold text-white">{formatFcfa(cost)} / 1 000</span>
                    <span className="block text-zinc-500">{it.rate} (devise fournisseur)</span>
                  </span>
                  <button type="button" onClick={() => useCatalogItem(it)} className="btn btn-ghost btn-sm">Utiliser</button>
                </li>
              );
            })}
            {!importLoading && !importError && importItems.length === 0 && <li className="p-6 text-center text-sm text-zinc-500">Aucun résultat.</li>}
          </ul>
        </Modal>
      )}

      {/* ───────── Formulaire service ───────── */}
      {editing && (
        <Modal title={editing.id ? 'Modifier le service' : 'Nouveau service'} onClose={() => setEditing(null)} wide>
          <form onSubmit={saveService} className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="s-name" className="label">Nom affiché</label>
              <input id="s-name" required minLength={3} value={editing.name ?? ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="input" placeholder="Abonnés TikTok [Garantie 30j]" />
            </div>
            <div>
              <label htmlFor="s-platform" className="label">Plateforme</label>
              <select id="s-platform" value={editing.platform} onChange={(e) => setEditing({ ...editing, platform: e.target.value as Platform })} className="input">
                {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="s-cat" className="label">Type</label>
              <select id="s-cat" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value as ServiceCategory })} className="input">
                {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="s-tier" className="label">Gamme</label>
              <select id="s-tier" value={editing.tier} onChange={(e) => setEditing({ ...editing, tier: e.target.value as ServiceTier })} className="input">
                {TIERS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="s-est" className="label">Délai estimé</label>
              <input id="s-est" value={editing.deliveryEstimate ?? ''} onChange={(e) => setEditing({ ...editing, deliveryEstimate: e.target.value })} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="s-desc" className="label">Description</label>
              <textarea id="s-desc" rows={2} value={editing.description ?? ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className="input" maxLength={400} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="s-prov" className="label">Fournisseur</label>
              <select id="s-prov" value={editing.providerId ?? ''} onChange={(e) => setEditing({ ...editing, providerId: e.target.value || null })} className="input">
                <option value="">— Aucun (simulation uniquement) —</option>
                {providers.map((p) => <option key={p.id} value={p.id}>{p.name}{p.isActive ? '' : ' (désactivé)'}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="s-pid" className="label">ID du service chez le fournisseur</label>
              <input id="s-pid" type="number" required min={1} value={editing.providerServiceId ?? ''} onChange={(e) => setEditing({ ...editing, providerServiceId: Number(e.target.value) })} className="input" />
            </div>
            <div>
              <label htmlFor="s-cost" className="label">Coût fournisseur / 1 000 (FCFA)</label>
              <input id="s-cost" type="number" min={0} value={editing.providerCostFcfa ?? 0} onChange={(e) => setEditing({ ...editing, providerCostFcfa: Number(e.target.value) })} className="input" />
            </div>
            <div>
              <label htmlFor="s-rate" className="label">Prix de vente / 1 000 (FCFA)</label>
              <input id="s-rate" type="number" required min={1} value={editing.ratePer1000Fcfa ?? ''} onChange={(e) => setEditing({ ...editing, ratePer1000Fcfa: Number(e.target.value) })} className="input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-min" className="label">Min.</label>
                <input id="s-min" type="number" required min={1} value={editing.minQuantity ?? ''} onChange={(e) => setEditing({ ...editing, minQuantity: Number(e.target.value) })} className="input" />
              </div>
              <div>
                <label htmlFor="s-max" className="label">Max.</label>
                <input id="s-max" type="number" required min={1} value={editing.maxQuantity ?? ''} onChange={(e) => setEditing({ ...editing, maxQuantity: Number(e.target.value) })} className="input" />
              </div>
            </div>
            <label className="flex items-center gap-3 text-sm text-zinc-300 sm:col-span-2">
              <input type="checkbox" checked={editing.isActive !== false} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} className="h-4 w-4 accent-orange-500" />
              Service visible et commandable
            </label>
            <div className="flex justify-end gap-3 sm:col-span-2">
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost">Annuler</button>
              <button type="submit" disabled={savingService} className="btn btn-primary">
                {savingService ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
