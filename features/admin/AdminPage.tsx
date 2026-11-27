'use client';



import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import Image from 'next/image';

import {

  Activity,

  BadgeCheck,

  Boxes,

  CircleDollarSign,

  ClipboardList,

  Gamepad2,

  ImagePlus,

  KeyRound,

  LoaderCircle,

  LogOut,

  Pencil,

  PackageCheck,

  RefreshCw,

  Search,

  Settings2,

  ShieldCheck,

  TriangleAlert,

  Trash2,

  Wallet,

} from 'lucide-react';

import { motion } from 'framer-motion';

import { getErrorMessage, getGameImageUrl } from '@/lib/api';
import {
  ADMIN_API_BASE,
  ADMIN_TOKEN_KEY,
  adminRequest,
  captureRequest,
  getGamesFromResponse,
  isRecord,
} from './api';
import { formatCurrency, getStatusClass } from './formatters';
import {
  getDefaultPackageType,
  packageNameForGame,
  packageNameWithType,
  PACKAGE_TYPES,
} from '@/lib/gamePackages';
import AdminSignIn from './components/AdminSignIn';
import OrderTable from './components/OrderTable';
import SecretField from './components/SecretField';
import StatCard from './components/StatCard';
import type {
  AdminOrder,
  AdminSecretFields,
  DashboardSummary,
  GameRecord,
  GatewaySettings,
  PackageRecord,
  PageResult,
} from './types';



export default function AdminPage() {

  const [token, setToken] = useState('');

  const [ready, setReady] = useState(false);

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  const [orders, setOrders] = useState<PageResult<AdminOrder> | null>(null);

  const [games, setGames] = useState<GameRecord[]>([]);

  const [packages, setPackages] = useState<PackageRecord[]>([]);

  const [gateway, setGateway] = useState<GatewaySettings | null>(null);

  const [secretInputs, setSecretInputs] = useState<AdminSecretFields>({

    bakong_api_token: '',

    bakong_webhook_secret: '',

    supplier_api_token: '',

  });

  const [query, setQuery] = useState('');

  const [paymentFilter, setPaymentFilter] = useState('');

  const [deliveryFilter, setDeliveryFilter] = useState('');

  const [orderPageNumber, setOrderPageNumber] = useState(1);

  const [section, setSection] = useState<'overview' | 'games' | 'orders' | 'packages' | 'gateway'>('overview');

  const [gameImage, setGameImage] = useState<File | null>(null);

  const [editingGameId, setEditingGameId] = useState<number | null>(null);

  const [addingPackageGameId, setAddingPackageGameId] = useState<number | null>(null);

  const [notice, setNotice] = useState('');

  const [error, setError] = useState('');

  const [busy, setBusy] = useState(false);

  const gameImagePreview = useMemo(

    () => gameImage ? URL.createObjectURL(gameImage) : '',

    [gameImage],

  );

  const gameRecords = Array.isArray(games) ? games : [];



  useEffect(() => () => {

    if (gameImagePreview) URL.revokeObjectURL(gameImagePreview);

  }, [gameImagePreview]);



  useEffect(() => {

    const timer = window.setTimeout(() => {

      try {

        setToken(window.sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? '');

      } catch {

        setError('Browser session storage is unavailable. Enable it and reload the admin page.');

      } finally {

        setReady(true);

      }

    }, 0);



    return () => window.clearTimeout(timer);

  }, []);



  const loadDashboard = useCallback(async () => {

    if (!token) return;

    setError('');

    const [overview, gameList, orderResult, packageList, gatewaySettings] = await Promise.all([
      captureRequest(adminRequest<{ data: DashboardSummary }>(token, '/dashboard')),
      captureRequest(adminRequest<unknown>(token, '/games')),
      captureRequest(adminRequest<PageResult<AdminOrder>>(token, `/orders?q=${encodeURIComponent(query)}&payment_status=${paymentFilter}&delivery_status=${deliveryFilter}&page=${orderPageNumber}`)),
      captureRequest(adminRequest<{ data: PackageRecord[] }>(token, '/packages')),
      captureRequest(adminRequest<{ data: GatewaySettings }>(token, '/gateway-settings')),
    ]);

    const errors: string[] = [];
    if (overview.ok) setSummary(overview.value.data);
    else errors.push(getErrorMessage(overview.error));

    if (gameList.ok) {
      const gameData = getGamesFromResponse(gameList.value);
      if (gameData) {
        setGames(gameData);
      } else {
        const response = gameList.value;
        const responseKeys = response && typeof response === 'object'
          ? Object.keys(response).join(', ') || '(none)'
          : typeof response;
        const responseMessage = response && typeof response === 'object'
          ? (response as { message?: unknown }).message
          : undefined;
        const detail = typeof responseMessage === 'string' ? ` API message: ${responseMessage}` : '';
        errors.push(`The admin games API returned an unexpected response (keys: ${responseKeys}). Expected an array of games.${detail}`);
      }
    } else {
      errors.push(getErrorMessage(gameList.error));
    }

    if (orderResult.ok) setOrders(orderResult.value);
    else errors.push(getErrorMessage(orderResult.error));

    if (packageList.ok) setPackages(packageList.value.data);
    else errors.push(getErrorMessage(packageList.error));

    if (gatewaySettings.ok) setGateway(gatewaySettings.value.data);
    else errors.push(getErrorMessage(gatewaySettings.error));

    if (errors.length) {
      setError(errors.join(' '));
      const sessionExpired = errors.some((message) =>
        message.startsWith('[401]')
        || message.startsWith('[419]')
        || message.startsWith('[403]')
        || message.toLowerCase().includes('unauthenticated')
        || message.toLowerCase().includes('token has expired'),
      );

      if (sessionExpired) {
        try {
          window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        } catch {
          // Storage may be disabled.
        }
        setToken('');
        setSummary(null);
        setOrders(null);
        setGateway(null);
        setError('Your admin session has expired. Sign in again.');
      }
    }

  }, [deliveryFilter, orderPageNumber, paymentFilter, query, token]);



  useEffect(() => {

    if (!token) return;

    const timer = window.setTimeout(() => void loadDashboard(), 0);

    return () => window.clearTimeout(timer);

  }, [loadDashboard, token]);



  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const url = `${ADMIN_API_BASE}/login`;

    try {
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
          cache: 'no-store',
          signal: AbortSignal.timeout(20000),
        });
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === 'TimeoutError') {
          throw new Error('Sign in took too long (20 seconds). The server may be waking up; please try again.');
        }
        throw new Error(`Could not reach the dashboard API proxy at ${url}. Check that the frontend server is running.`);
      }

      const responseText = await response.text();
      let responseBody: unknown = {};
      if (responseText) {
        try {
          responseBody = JSON.parse(responseText);
        } catch {
          throw new Error(`The server returned a non-JSON response (HTTP ${response.status}). Check your Laravel Render logs.`);
        }
      }
      const body = isRecord(responseBody) ? responseBody : {};
      if (!response.ok) {
        const message = typeof body.message === 'string' ? body.message : 'Unable to sign in.';
        throw new Error(`[${response.status}] ${message}`);
      }
      if (typeof body.token !== 'string' || !body.token) {
        throw new Error('Login succeeded but Laravel did not return an API token. Check the login controller response.');
      }

      window.sessionStorage.setItem(ADMIN_TOKEN_KEY, body.token);
      setPassword('');
      setToken(body.token);
      const user = isRecord(body.user) ? body.user : {};
      setNotice(`Signed in as ${typeof user.name === 'string' ? user.name : email}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };



  const logout = async () => {

    setBusy(true);
    try {
      try {
        await adminRequest(token, '/logout', { method: 'POST' });
      } catch {
        // The local session is cleared even if the API is unavailable.
      }

      try {
        window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      } catch {
        // Keep the current view responsive if browser storage is unavailable.
      }

      setToken('');
      setSummary(null);
    } finally {
      setBusy(false);
    }

  };



  const visibleOrders = useMemo(() => orders?.data ?? [], [orders]);



  const savePackage = async (pkg: PackageRecord) => {

    setBusy(true);

    setError('');

    try {

      await adminRequest(token, `/packages/${pkg.id}`, {

        method: 'PATCH',

        body: JSON.stringify({

          price_usd: Number(pkg.price_usd),

          price_khr: Number(pkg.price_khr),

          supplier_sku: pkg.supplier_sku,

          supplier_cost_usd: pkg.supplier_cost_usd === '' ? null : Number(pkg.supplier_cost_usd),

          supplier_cost_khr: pkg.supplier_cost_khr === null ? null : Number(pkg.supplier_cost_khr),

          markup_percent: pkg.markup_percent === null ? null : Number(pkg.markup_percent),

          is_active: pkg.is_active,

        }),

      });

      setNotice(`${pkg.name} saved.`);

      await loadDashboard();

    } catch (requestError) {

      setError(getErrorMessage(requestError));

    } finally {

      setBusy(false);

    }

  };



  const createGame = async (event: FormEvent<HTMLFormElement>) => {

    event.preventDefault();

    const form = event.currentTarget;

    setBusy(true);

    setError('');

    try {

      const formData = new FormData(form);
      formData.set('package_name', packageNameWithType(
        String(formData.get('package_name') ?? ''),
        String(formData.get('package_type') ?? 'game_default'),
        String(formData.get('name') ?? ''),
      ));
      formData.delete('package_type');

      const result = await adminRequest<{ data: { name: string; slug: string } }>(token, '/games', {

        method: 'POST',

        body: formData,

      });

      form.reset();

      setGameImage(null);

      setNotice(`${result.data.name} and its first package were added to the storefront.`);

      await loadDashboard();

    } catch (requestError) {

      setError(getErrorMessage(requestError));

    } finally {

      setBusy(false);

    }

  };



  const updateGame = async (event: FormEvent<HTMLFormElement>, game: GameRecord) => {

    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    formData.set('has_zone_id', formData.has('has_zone_id') ? '1' : '0');
    formData.set('is_active', formData.has('is_active') ? '1' : '0');

    setBusy(true);
    setError('');

    try {
      await adminRequest(token, `/games/${game.id}`, { method: 'POST', body: formData });
      setEditingGameId(null);
      setNotice(`${game.name} was updated.`);
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const setGameActive = async (game: GameRecord, isActive: boolean) => {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await adminRequest(token, `/games/${game.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      });
      setNotice(`${game.name} was ${isActive ? 'activated' : 'deactivated'}.`);
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };



  const deleteGame = async (game: GameRecord) => {

    if (!window.confirm(`Delete ${game.name} and its packages? If it has order history, it will be kept and set inactive instead.`)) return;

    setBusy(true);
    setError('');
    setNotice('');

    try {
      await adminRequest(token, `/games/${game.id}`, { method: 'DELETE' });
      setNotice(`${game.name} was deleted.`);
      await loadDashboard();
    } catch (requestError) {
      const hasOrderHistory = requestError instanceof Error
        && requestError.message.includes('This game has order history and cannot be deleted.');

      if (!hasOrderHistory) {
        setError(getErrorMessage(requestError));
        return;
      }

      try {
        await adminRequest(token, `/games/${game.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: false }),
        });
        setNotice(`${game.name} has order history, so it was set inactive to preserve past orders.`);
        await loadDashboard();
      } catch (deactivationError) {
        setError(getErrorMessage(deactivationError));
      }
    } finally {
      setBusy(false);
    }
  };



  const createPackage = async (event: FormEvent<HTMLFormElement>, game: GameRecord) => {

    event.preventDefault();

    const form = event.currentTarget;

    const formData = new FormData(form);
    formData.set('name', packageNameWithType(
      String(formData.get('name') ?? ''),
      String(formData.get('package_type') ?? 'game_default'),
      game.name,
    ));
    formData.delete('package_type');

    setBusy(true);

    setError('');

    try {

      await adminRequest(token, `/games/${game.id}/packages`, {

        method: 'POST',

        body: formData,

      });

      form.reset();

      setAddingPackageGameId(null);

      setNotice(`New top-up option added to ${game.name}.`);

      await loadDashboard();

    } catch (requestError) {

      setError(getErrorMessage(requestError));

    } finally {

      setBusy(false);

    }

  };



  const saveGateway = async (event: FormEvent<HTMLFormElement>) => {

    event.preventDefault();

    if (!gateway) return;

    const payload: Record<string, string> = {

      bakong_mode: 'live',

      bakong_account_id: gateway.bakong_account_id ?? '',

      bakong_merchant_name: gateway.bakong_merchant_name ?? '',

      bakong_merchant_city: gateway.bakong_merchant_city ?? '',

      supplier_mode: gateway.supplier_mode,

      supplier_url: gateway.supplier_url ?? '',

    };

    for (const key of ['bakong_api_token', 'bakong_webhook_secret', 'supplier_api_token']) {

      const value = secretInputs[key as keyof typeof secretInputs];

      if (value) payload[key] = value;

    }

    const form = event.currentTarget;


    setBusy(true);

    setError('');

    try {

      await adminRequest(token, '/gateway-settings', { method: 'PUT', body: JSON.stringify(payload) });

      setNotice('Gateway credentials saved encrypted. Secret values are never returned to the browser.');

      form.reset();

      setSecretInputs({ bakong_api_token: '', bakong_webhook_secret: '', supplier_api_token: '' });

      await loadDashboard();

    } catch (requestError) {

      setError(getErrorMessage(requestError));

    } finally {

      setBusy(false);

    }

  };



  const retryDelivery = async (orderId: number, orderNumber: string) => {

    setBusy(true);

    setError('');

    try {

      await adminRequest(token, `/orders/${orderId}/retry-delivery`, { method: 'POST' });

      setNotice(`Delivery retry submitted for ${orderNumber}.`);

      await loadDashboard();

    } catch (requestError) {

      setError(getErrorMessage(requestError));

    } finally {

      setBusy(false);

    }

  };

  const deleteOrder = async (orderNumber: string) => {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await adminRequest(token, `/orders/${encodeURIComponent(orderNumber)}`, { method: 'DELETE' });
      setNotice(`Unpaid order ${orderNumber} was deleted.`);
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  const updateOrder = async (
    orderNumber: string,
    payload: {
      player_id: string;
      zone_id: string;
      package_id: number;
      payment_status: AdminOrder['payment_status'];
      delivery_status: AdminOrder['delivery_status'];
    },
  ) => {
    setBusy(true);
    setError('');
    setNotice('');

    try {
      await adminRequest(token, `/orders/${encodeURIComponent(orderNumber)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setNotice('Order was updated.');
      await loadDashboard();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };



  if (!ready) {

    return <main className="admin-shell flex min-h-screen items-center justify-center text-slate-400"><LoaderCircle className="animate-spin" /> <span className="ml-3">Loading secure command centerâ€¦</span></main>;

  }



  if (!token) {

    return (
      <AdminSignIn
        email={email}
        password={password}
        error={error}
        busy={busy}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onSubmit={login}
      />
    );

  }



  return (

    <main className="admin-shell min-h-screen text-slate-100">
      <div className="admin-frame mx-auto flex max-w-[1500px] gap-0">

        <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b111c] px-5 py-6 lg:flex">

          <div className="flex items-center gap-3 px-2">

            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300 text-slate-950"><Gamepad2 size={20} /></span>

            <div><p className="font-black tracking-tight text-white">NEXUS<span className="text-cyan-300">.</span></p><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Store admin</p></div>

          </div>

          <p className="mb-3 mt-10 px-3 text-[10px] font-black uppercase tracking-[0.18em] text-slate-600">Workspace</p>

          <nav className="space-y-1">

            {([

              ['overview', 'Overview', Activity],

              ['games', 'Games & images', ImagePlus],

              ['orders', 'Orders', ClipboardList],

              ['packages', 'Packages & margins', Boxes],

              ['gateway', 'Gateway settings', Settings2],

            ] as const).map(([key, label, Icon]) => (

              <button key={key} type="button" onClick={() => setSection(key)} className={`admin-nav-item ${section === key ? 'admin-nav-active' : ''}`}>

                <Icon size={17} /> {label}

              </button>

            ))}

          </nav>

          <div className="mt-auto rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">

            <p className="flex items-center gap-2 text-xs font-bold text-slate-300"><ShieldCheck size={15} className="text-emerald-300" /> Admin session protected</p>

            <button type="button" onClick={logout} className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-white"><LogOut size={15} /> Sign out</button>

          </div>

        </aside>



        <div className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:px-10 lg:py-8">

          <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

            <div>

              <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">Store operations</p>

              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Dashboard</h1>

            </div>

            <div className="flex items-center gap-3">

              <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] px-3 py-2 text-xs font-semibold text-slate-400 sm:flex"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Admin API connected</span>

              <button type="button" onClick={() => void loadDashboard()} className="admin-icon-button" aria-label="Refresh dashboard"><RefreshCw size={17} /></button>

              <button type="button" onClick={logout} className="admin-icon-button lg:hidden" aria-label="Sign out"><LogOut size={17} /></button>

            </div>

          </header>



          <nav className="mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">

            {(['overview', 'games', 'orders', 'packages', 'gateway'] as const).map((key) => (

              <button key={key} type="button" onClick={() => setSection(key)} className={`admin-mobile-tab ${section === key ? 'admin-mobile-tab-active' : ''}`}>{key}</button>

            ))}

          </nav>



          {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/[0.08] p-4 text-sm text-rose-100"><TriangleAlert size={17} className="mt-0.5 shrink-0" />{error}</div>}

          {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3 text-sm text-emerald-200">{notice}</div>}



          <motion.div key={section} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>

          {section === 'overview' && (

            <>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                <StatCard label="Total sales Â· USD" value={formatCurrency(summary?.sales_usd ?? 0, 'USD')} note="Confirmed payments only" icon={CircleDollarSign} accent="text-cyan-200 bg-cyan-300/10" />

                <StatCard label="Total sales · KHR" value={formatCurrency(summary?.sales_khr ?? 0, 'KHR')} note="Confirmed payments only" icon={Wallet} accent="text-violet-200 bg-violet-300/10" />

                <StatCard label="Orders" value={(summary?.total_orders ?? 0).toLocaleString()} note="All-time order volume" icon={ClipboardList} accent="text-amber-200 bg-amber-300/10" />

                <StatCard label="Success rate" value={`${summary?.success_rate ?? 0}%`} note="Paid and delivered orders" icon={PackageCheck} accent="text-emerald-200 bg-emerald-300/10" />

              </div>

              <section className="admin-panel mt-6">

                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">

                  <div><p className="admin-label">Store catalog</p><h2 className="mt-1 text-lg font-bold text-white">Games</h2></div>

                  <div className="flex items-center gap-3">

                    <span className="admin-status status-info">{gameRecords.length} games Â· {gameRecords.reduce((total, game) => total + game.packages_count, 0)} packages</span>

                    <button type="button" onClick={() => setSection('games')} className="text-xs font-bold text-cyan-200">Manage games</button>

                  </div>

                </div>

                {gameRecords.length ? (

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

                    {gameRecords.map((game) => {

                      const imageUrl = getGameImageUrl(game.icon_url || game.banner_url);

                      return (

                        <article key={game.id} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">

                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cyan-300/[0.08] text-cyan-200">

                            {imageUrl

                              ? <Image src={imageUrl} alt="" width={48} height={48} unoptimized className="h-full w-full object-cover" />

                              : <Gamepad2 size={20} />}

                          </div>

                          <div className="min-w-0 flex-1">

                            <p className="truncate text-sm font-bold text-white">{game.name}</p>

                            <p className="mt-1 truncate text-xs text-slate-500">{game.packages_count} packages Â· {game.category}</p>

                          </div>

                          <span className={`h-2 w-2 shrink-0 rounded-full ${game.is_active ? 'bg-emerald-400' : 'bg-slate-600'}`} title={game.is_active ? 'Active' : 'Inactive'} />

                        </article>

                      );

                    })}

                  </div>

                ) : (

                  <p className="py-5 text-sm text-slate-500">No games found in the connected database.</p>

                )}

              </section>

              <section className="admin-panel mt-6">

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                  <div><p className="admin-label">Latest activity</p><h2 className="mt-1 text-lg font-bold text-white">Recent orders</h2></div>

                  <div className="flex items-center gap-2"><span className={`admin-status ${getStatusClass(summary?.supplier_status ?? 'not_configured')}`}>Supplier {summary?.supplier_status?.replace('_', ' ') ?? 'loading'}</span><span className="admin-status status-info">Bakong {summary?.payment_mode ?? 'loading'}</span></div>

                </div>

                <OrderTable
                  orders={summary?.recent_orders ?? []}
                  onRetry={retryDelivery}
                  onDelete={deleteOrder}
                  onEdit={updateOrder}
                  packages={packages}
                  busy={busy}
                />

              </section>

              <div className="mt-5 grid gap-4 xl:grid-cols-2">

                <div className="admin-panel flex items-center gap-4"><span className="admin-stat-icon bg-cyan-300/10 text-cyan-200"><Activity size={20} /></span><div><p className="admin-label">Payment gateway mode</p><p className="mt-1 font-bold capitalize text-white">{summary?.payment_mode ?? 'Loading'}</p></div><span className="ml-auto text-xs text-slate-500">Configured by administrator</span></div>

                <div className="admin-panel flex items-center gap-4"><span className={`admin-stat-icon ${summary?.supplier_status === 'configured' ? 'bg-emerald-300/10 text-emerald-200' : 'bg-amber-300/10 text-amber-200'}`}><BadgeCheck size={20} /></span><div><p className="admin-label">Supplier integration</p><p className="mt-1 font-bold capitalize text-white">{summary?.supplier_status?.replace('_', ' ') ?? 'Loading'}</p></div><button type="button" onClick={() => setSection('gateway')} className="ml-auto text-xs font-bold text-cyan-200">Configure</button></div>

              </div>

            </>

          )}



          {section === 'games' && (

            <div className="space-y-5">

              <form onSubmit={createGame} className="space-y-5">

                <section className="admin-panel">

                <div className="mb-5 flex items-center gap-3">

                  <span className="admin-stat-icon bg-cyan-300/10 text-cyan-200"><ImagePlus size={19} /></span>

                  <div><p className="admin-label">Store catalog</p><h2 className="mt-1 text-lg font-bold text-white">Create a game</h2><p className="mt-1 text-sm text-slate-500">Upload artwork and add the first top-up package so customers can order it immediately.</p></div>

                </div>

                <div className="grid gap-4 md:grid-cols-2">

                  <label className="admin-field-label">Game name<input name="name" required maxLength={120} className="admin-input" placeholder="e.g. Mobile Legends" /></label>

                  <label className="admin-field-label">Publisher<input name="publisher" required maxLength={120} className="admin-input" placeholder="e.g. Moonton" /></label>

                  <label className="admin-field-label">Category<input name="category" required maxLength={80} className="admin-input" placeholder="e.g. MOBA" /></label>

                  <label className="admin-field-label">Requires zone/server ID<select name="has_zone_id" defaultValue="0" className="admin-input"><option value="0">No</option><option value="1">Yes</option></select></label>

                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">

                  <label className="admin-field-label">Game image (JPG, PNG, or WebP; max 5 MB)<input name="image" type="file" required accept="image/jpeg,image/png,image/webp" onChange={(event) => setGameImage(event.currentTarget.files?.[0] ?? null)} className="admin-input file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-300/10 file:px-3 file:py-2 file:text-xs file:font-bold file:text-cyan-100" /><span className="text-[11px] text-slate-600">This image is used for the storefront banner and game icon.</span></label>

                  <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/[0.12] bg-[#0a111d]">

                    {gameImagePreview ? <Image src={gameImagePreview} alt="Selected game artwork preview" width={440} height={128} unoptimized className="h-32 w-full object-cover" /> : <span className="flex items-center gap-2 text-xs text-slate-600"><ImagePlus size={17} /> Image preview</span>}

                  </div>

                </div>

                </section>

                <section className="admin-panel">

                <div className="mb-5"><p className="admin-label">First package</p><h2 className="mt-1 text-lg font-bold text-white">Make the game purchasable</h2></div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">

                  <label className="admin-field-label">Package name<input name="package_name" required maxLength={120} className="admin-input" placeholder="e.g. 86 Diamonds" /></label>

                  <label className="admin-field-label">Package type<select name="package_type" required defaultValue="game_default" className="admin-input"><option value="game_default">Match game currency automatically</option>{Object.entries(PACKAGE_TYPES).map(([value, type]) => <option key={value} value={value}>{type.label}</option>)}</select></label>

                  <label className="admin-field-label">Price USD<input name="price_usd" required type="number" min="0.01" max="999999" step="0.01" className="admin-input" /></label>

                  <label className="admin-field-label">Price KHR<input name="price_khr" required type="number" min="1" max="99999999" step="1" className="admin-input" /></label>

                  <label className="admin-field-label">Supplier SKU<input name="supplier_sku" required maxLength={120} className="admin-input" placeholder="Provider product code" /></label>

                </div>

                </section>

                <div className="flex justify-end"><button disabled={busy} className="admin-primary-button">{busy ? 'Creating gameâ€¦' : 'Create game & package'}</button></div>

              </form>

              <section className="admin-panel">

                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">

                  <div><p className="admin-label">Database catalog</p><h2 className="mt-1 text-lg font-bold text-white">Existing games</h2></div>

                  <span className="admin-status status-info">{gameRecords.length} games Â· {gameRecords.reduce((total, game) => total + game.packages_count, 0)} packages</span>

                </div>

                <div className="space-y-3">

                  {gameRecords.map((game) => {

                    const imageUrl = getGameImageUrl(game.icon_url || game.banner_url);

                    return (

                    <article key={game.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">

                      <div className="flex flex-wrap items-center gap-4">

                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cyan-300/[0.08] text-cyan-200">

                          {imageUrl

                            ? <Image src={imageUrl} alt="" width={56} height={56} unoptimized className="h-full w-full object-cover" />

                            : <Gamepad2 size={22} />}

                        </div>

                        <div className="min-w-0 flex-1">

                          <p className="truncate font-bold text-white">{game.name}</p>

                          <p className="mt-1 text-xs text-slate-500">{game.publisher} Â· {game.category} Â· {game.slug}</p>

                        </div>

                        <div className="flex flex-wrap items-center gap-2">

                          <span className="admin-status status-info">{game.packages_count} packages</span>

                          {game.has_zone_id && <span className="admin-status status-wait">Zone ID required</span>}

                          <span className={`admin-status ${game.is_active ? 'status-good' : 'status-bad'}`}>{game.is_active ? 'Active' : 'Inactive'}</span>

                          <button type="button" disabled={busy} onClick={() => { setEditingGameId(editingGameId === game.id ? null : game.id); setAddingPackageGameId(null); }} className="admin-small-button">

                            <Pencil size={13} /> {editingGameId === game.id ? 'Cancel edit' : 'Edit'}

                          </button>

                          {!game.is_active && (
                            <button type="button" disabled={busy} onClick={() => void setGameActive(game, true)} className="admin-small-button text-emerald-200">

                              <BadgeCheck size={13} /> Activate

                            </button>
                          )}

                          <button type="button" disabled={busy} onClick={() => void deleteGame(game)} className="admin-small-button text-rose-200">

                            <Trash2 size={13} /> Delete

                          </button>

                          <button type="button" onClick={() => setAddingPackageGameId(addingPackageGameId === game.id ? null : game.id)} className="admin-small-button">

                            {addingPackageGameId === game.id ? 'Cancel' : 'Add top-up'}

                          </button>

                        </div>

                      </div>

                      {editingGameId === game.id && (

                        <form onSubmit={(event) => void updateGame(event, game)} className="mt-4 grid gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-2 xl:grid-cols-3">

                          <label className="admin-field-label">Game name<input name="name" required maxLength={120} defaultValue={game.name} className="admin-input" /></label>

                          <label className="admin-field-label">Publisher<input name="publisher" required maxLength={120} defaultValue={game.publisher} className="admin-input" /></label>

                          <label className="admin-field-label">Category<input name="category" required maxLength={80} defaultValue={game.category} className="admin-input" /></label>

                          <label className="admin-field-label">Replace artwork (optional)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="admin-input" /></label>

                          <div className="flex flex-wrap items-center gap-5 text-sm text-slate-300">

                            <label className="flex items-center gap-2"><input name="has_zone_id" type="checkbox" defaultChecked={game.has_zone_id} />Requires Zone ID</label>

                            <label className="flex items-center gap-2"><input name="is_active" type="checkbox" defaultChecked={game.is_active} />Active on storefront</label>

                          </div>

                          <div className="flex items-end gap-2">

                            <button type="submit" disabled={busy} className="admin-primary-button">{busy ? 'Savingâ€¦' : 'Save game'}</button>

                            <button type="button" disabled={busy} onClick={() => setEditingGameId(null)} className="admin-small-button">Cancel</button>

                          </div>

                        </form>

                      )}

                      {addingPackageGameId === game.id && (

                        <form onSubmit={(event) => void createPackage(event, game)} className="mt-4 grid min-w-0 grid-cols-1 gap-4 border-t border-white/[0.07] pt-4 sm:grid-cols-2 lg:grid-cols-4">

                          <label className="admin-field-label">Package amount or title<input name="name" required maxLength={120} className="admin-input" placeholder="e.g. 172 or 7 days" /></label>

                          <label className="admin-field-label">Package type<select name="package_type" required defaultValue="game_default" className="admin-input"><option value="game_default">Game default ({PACKAGE_TYPES[getDefaultPackageType(game.name)].label})</option>{Object.entries(PACKAGE_TYPES).map(([value, type]) => <option key={value} value={value}>{type.label}</option>)}</select></label>

                          <label className="admin-field-label">Price USD<input name="price_usd" required type="number" min="0.01" max="999999" step="0.01" className="admin-input" /></label>

                          <label className="admin-field-label">Price KHR<input name="price_khr" required type="number" min="1" max="99999999" step="1" className="admin-input" /></label>

                          <label className="admin-field-label">Supplier SKU<input name="supplier_sku" required maxLength={120} className="admin-input" placeholder="Provider product code" /></label>

                          <label className="admin-field-label">Package artwork (optional)<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="admin-input" /></label>

                          <label className="admin-field-label min-w-0">Badge (optional)<input name="badge" maxLength={40} className="admin-input" placeholder="Popular" /></label>

                          <button type="submit" disabled={busy} className="admin-primary-button w-full self-end">{busy ? 'Savingâ€¦' : 'Add package'}</button>

                        </form>

                      )}

                    </article>

                    );

                  })}

                  {!gameRecords.length && <p className="py-8 text-center text-sm text-slate-500">No games found in the connected database.</p>}

                </div>

              </section>

            </div>

          )}



          {section === 'orders' && (

            <section className="admin-panel">

              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">

                <div><p className="admin-label">Transactions</p><h2 className="mt-1 text-lg font-bold text-white">Order management</h2></div>

                <div className="flex flex-wrap gap-2">

                  <label className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input aria-label="Search orders" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order or player" className="admin-filter-input pl-9" /></label>

                  <select aria-label="Filter payment status" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} className="admin-filter-input"><option value="">All payments</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select>

                  <select aria-label="Filter delivery status" value={deliveryFilter} onChange={(event) => setDeliveryFilter(event.target.value)} className="admin-filter-input"><option value="">All delivery</option><option value="pending">Pending</option><option value="processing">Processing</option><option value="completed">Completed</option><option value="failed">Failed</option></select>

                </div>

              </div>

              <OrderTable
                orders={visibleOrders}
                onRetry={retryDelivery}
                onDelete={deleteOrder}
                onEdit={updateOrder}
                packages={packages}
                busy={busy}
              />

              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">

                <span>{orders?.total ?? 0} orders</span>

                <div className="flex items-center gap-3"><span>Page {orders?.current_page ?? 1} of {orders?.last_page ?? 1}</span><button type="button" disabled={!orders || orders.current_page <= 1} onClick={() => setOrderPageNumber((page) => Math.max(1, page - 1))} className="admin-small-button">Previous</button><button type="button" disabled={!orders || orders.current_page >= orders.last_page} onClick={() => setOrderPageNumber((page) => page + 1)} className="admin-small-button">Next</button></div>

              </div>

            </section>

          )}



          {section === 'packages' && (

            <section className="admin-panel">

              <div className="mb-5"><p className="admin-label">Catalog controls</p><h2 className="mt-1 text-lg font-bold text-white">Package & margin manager</h2><p className="mt-2 text-sm text-slate-500">Margin is applied to supplier cost when both cost and markup are set.</p></div>

              <div className="space-y-3">

                {packages.map((pkg, index) => (

                  <div key={pkg.id} className="grid gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 xl:grid-cols-[1.2fr_repeat(5,minmax(100px,1fr))_auto]">

                    <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300/[0.08] text-cyan-200"><Gamepad2 size={18} /></span><div><p className="text-sm font-bold text-white">{packageNameForGame(pkg.name, pkg.game.name)}</p><p className="text-xs text-slate-500">{pkg.game.name}</p></div></div>

                    <label className="admin-field-label">Price USD<input aria-label={`${pkg.name} USD price`} type="number" min="0" step="0.01" value={pkg.price_usd} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, price_usd: event.target.value } : item))} className="admin-input admin-input-compact" /></label>

                    <label className="admin-field-label">Price KHR<input aria-label={`${pkg.name} KHR price`} type="number" min="0" step="1" value={pkg.price_khr} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, price_khr: Number(event.target.value) } : item))} className="admin-input admin-input-compact" /></label>

                    <label className="admin-field-label">Cost USD<input aria-label={`${pkg.name} supplier USD cost`} type="number" min="0" step="0.01" value={pkg.supplier_cost_usd ?? ''} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, supplier_cost_usd: event.target.value } : item))} className="admin-input admin-input-compact" /></label>

                    <label className="admin-field-label">Cost KHR<input aria-label={`${pkg.name} supplier KHR cost`} type="number" min="0" step="1" value={pkg.supplier_cost_khr ?? ''} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, supplier_cost_khr: event.target.value === '' ? null : Number(event.target.value) } : item))} className="admin-input admin-input-compact" /></label>

                    <div className="grid grid-cols-2 gap-2"><label className="admin-field-label">Markup %<input aria-label={`${pkg.name} markup percentage`} type="number" min="0" step="0.1" value={pkg.markup_percent ?? ''} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, markup_percent: event.target.value || null } : item))} className="admin-input admin-input-compact" /></label><label className="admin-field-label">Supplier SKU<input aria-label={`${pkg.name} supplier SKU`} value={pkg.supplier_sku} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, supplier_sku: event.target.value } : item))} className="admin-input admin-input-compact" /></label></div>

                    <div className="flex items-end gap-2"><label className="mb-2 flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={pkg.is_active} onChange={(event) => setPackages((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, is_active: event.target.checked } : item))} />Active</label><button type="button" disabled={busy} onClick={() => void savePackage(pkg)} className="admin-small-button">Save</button></div>

                  </div>

                ))}

                {!packages.length && <p className="py-10 text-center text-sm text-slate-500">Loading packagesâ€¦</p>}

              </div>

            </section>

          )}



          {section === 'gateway' && gateway && (

            <form onSubmit={saveGateway} className="space-y-5">

              <section className="admin-panel">

                <div className="mb-5 flex items-center gap-3"><span className="admin-stat-icon bg-rose-300/10 text-rose-200"><Wallet size={19} /></span><div><p className="admin-label">Payment gateway</p><h2 className="mt-1 text-lg font-bold text-white">Bakong KHQR configuration</h2></div></div>

                <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-300/10 bg-emerald-300/[0.04] p-4"><div><p className="text-sm font-bold text-white">Payment mode</p><p className="mt-1 text-xs text-slate-500">Real merchant KHQR generated locally and checked with the Bakong Open API.</p></div><span className="admin-status status-good">Live payments</span></div>

                {!gateway.bakong_configuration_complete && (

                  <div role="status" className="mb-5 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-4 text-sm leading-6 text-amber-100">

                    <p className="font-bold">Bakong setup is incomplete. Checkout will remain unavailable until all required merchant details are saved.</p>

                    <p className="mt-1 text-xs text-amber-100/70">Required: Bakong account ID, merchant name, merchant city, and Bakong API token. Enter the verified account details provided by Bakong.</p>

                  </div>

                )}

                <div className="grid gap-4 md:grid-cols-2">

                  <label className="admin-field-label">Bakong account ID<input name="bakong_account_id" value={gateway.bakong_account_id ?? ''} onChange={(event) => setGateway({ ...gateway, bakong_account_id: event.target.value })} className="admin-input" /></label>

                  <label className="admin-field-label">Merchant name<input name="bakong_merchant_name" value={gateway.bakong_merchant_name ?? ''} onChange={(event) => setGateway({ ...gateway, bakong_merchant_name: event.target.value })} className="admin-input" /></label>

                  <label className="admin-field-label">Merchant city<input name="bakong_merchant_city" value={gateway.bakong_merchant_city ?? ''} onChange={(event) => setGateway({ ...gateway, bakong_merchant_city: event.target.value })} className="admin-input" /></label>

                  <SecretField name="bakong_api_token" label="Bakong API token" configured={gateway.bakong_api_token_configured} value={secretInputs.bakong_api_token} onChange={(value) => setSecretInputs({ ...secretInputs, bakong_api_token: value })} />

                  <SecretField name="bakong_webhook_secret" label="Optional webhook secret" configured={gateway.bakong_webhook_secret_configured} value={secretInputs.bakong_webhook_secret} onChange={(value) => setSecretInputs({ ...secretInputs, bakong_webhook_secret: value })} />

                </div>

              </section>

              <section className="admin-panel">

                <div className="mb-5 flex items-center gap-3"><span className="admin-stat-icon bg-violet-300/10 text-violet-200"><Boxes size={19} /></span><div><p className="admin-label">Wholesale delivery</p><h2 className="mt-1 text-lg font-bold text-white">Supplier API configuration</h2></div></div>

                <div className="mb-5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.025] p-4"><div><p className="text-sm font-bold text-white">Supplier mode</p><p className="mt-1 text-xs text-slate-500">Provider API must be confirmed before live top-ups.</p></div><select aria-label="Supplier mode" value={gateway.supplier_mode} onChange={(event) => setGateway({ ...gateway, supplier_mode: event.target.value as GatewaySettings['supplier_mode'] })} className="admin-filter-input"><option value="demo">Demo</option><option value="live">Live</option></select></div>

                <div className="grid gap-4 md:grid-cols-2">

                  <label className="admin-field-label">Supplier API endpoint<input name="supplier_url" value={gateway.supplier_url ?? ''} onChange={(event) => setGateway({ ...gateway, supplier_url: event.target.value })} placeholder="https://supplier.example/topup" className="admin-input" /></label>

                  <SecretField name="supplier_api_token" label="Wholesale B2B API key" configured={gateway.supplier_api_token_configured} value={secretInputs.supplier_api_token} onChange={(value) => setSecretInputs({ ...secretInputs, supplier_api_token: value })} />

                </div>

              </section>

              <div className="flex flex-wrap items-center justify-between gap-4"><p className="flex items-center gap-2 text-xs text-slate-500"><KeyRound size={14} /> Secrets are encrypted at rest and never echoed to the browser.</p><button disabled={busy} className="admin-primary-button">{busy ? 'Saving securelyâ€¦' : 'Save gateway configuration'}</button></div>

            </form>

          )}

          </motion.div>

        </div>

      </div>

    </main>

  );

}



