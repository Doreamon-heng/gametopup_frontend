'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  checkOrderStatus,
  createOrder,
  getErrorMessage,
  getGameImageUrl,
  getGames,
} from '@/lib/api';
import type { Game } from '@/lib/api';
import { StoreFooter, HowItWorks } from './components/StoreContentFooter';
import GameCatalog from './components/GameCatalog';
import PurchaseSection from './components/PurchaseSection';
import StoreHeader from './components/StoreHeader';
import { StoreHero } from './components/StoreHero';

const PENDING_ORDER_KEY = 'nexus.pending-order-number';

export default function Storefront() {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>([]);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<number | null>(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [playerId, setPlayerId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const [loadingGames, setLoadingGames] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingOrderNumber, setPendingOrderNumber] = useState<string | null>(null);
  const [checkingPreviousOrder, setCheckingPreviousOrder] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    getGames()
      .then((items) => {
        if (!cancelled) {
          setGames(items);
          setSelectedGameId(items[0]?.id ?? null);
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!cancelled) setLoadingGames(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const savedOrderNumber = window.localStorage.getItem(PENDING_ORDER_KEY);

    if (!savedOrderNumber) {
      queueMicrotask(() => {
        if (!cancelled) setCheckingPreviousOrder(false);
      });
      return () => { cancelled = true; };
    }

    queueMicrotask(() => {
      if (!cancelled) setPendingOrderNumber(savedOrderNumber);
    });
    checkOrderStatus(savedOrderNumber)
      .then((order) => {
        if (cancelled) return;
        if (order.payment_status === 'pending') {
          setPendingOrderNumber(order.order_number);
        } else {
          window.localStorage.removeItem(PENDING_ORDER_KEY);
          setPendingOrderNumber(null);
        }
      })
      .catch(() => {
        // Keep the order available to resume if its status cannot be checked yet.
      })
      .finally(() => {
        if (!cancelled) setCheckingPreviousOrder(false);
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!pendingOrderNumber) return;

    const checkPendingOrder = () => {
      void checkOrderStatus(pendingOrderNumber).then((order) => {
        if (order.payment_status === 'pending') return;
        window.localStorage.removeItem(PENDING_ORDER_KEY);
        setPendingOrderNumber(null);
      }).catch(() => undefined);
    };

    const interval = window.setInterval(checkPendingOrder, 20000);
    return () => window.clearInterval(interval);
  }, [pendingOrderNumber]);

  const selectedGame = games.find((game) => game.id === selectedGameId) ?? null;
  const selectedPackage = selectedGame?.packages.find((pkg) => pkg.id === selectedPackageId) ?? null;
  const packageGroups = selectedGame?.packages ?? [];
  const bannerIndex = games.length ? activeBannerIndex % games.length : 0;
  const bannerGame = games[bannerIndex] ?? null;
  const bannerImage = getGameImageUrl(bannerGame?.banner_url ?? null);
  const canCheckout = Boolean(
    selectedPackage
      && playerId.trim()
      && (!selectedGame?.has_zone_id || zoneId.trim())
      && !pendingOrderNumber
      && !checkingPreviousOrder
      && !submitting,
  );

  useEffect(() => {
    if (games.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      setActiveBannerIndex((index) => (index + 1) % games.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, [games.length]);

  const chooseGame = (game: Game) => {
    setSelectedGameId(game.id);
    setSelectedPackageId(null);
    setZoneId('');
    setError('');
  };

  const handleCheckout = async () => {
    if (!canCheckout || !selectedPackage) return;
    setSubmitting(true);
    setError('');

    try {
      const order = await createOrder({
        package_id: selectedPackage.id,
        player_id: playerId.trim(),
        zone_id: zoneId.trim() || undefined,
        currency: 'USD',
      });
      window.localStorage.setItem(PENDING_ORDER_KEY, order.order_number);
      router.push(`/checkout/${order.order_number}`);
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(message);
      setSubmitting(false);
    }
  };

  return (
    <>
    <main className="storefront-v2">
      <StoreHeader />

      <div className="store-main">
        <StoreHero
          game={bannerGame}
          image={bannerImage}
          index={bannerIndex}
          gameCount={games.length}
          onSelectIndex={setActiveBannerIndex}
        />
        <GameCatalog
          games={games}
          loading={loadingGames}
          selectedGameId={selectedGameId}
          onChooseGame={chooseGame}
        />

        <PurchaseSection
          selectedGame={selectedGame}
          packages={packageGroups}
          selectedPackage={selectedPackage}
          selectedPackageId={selectedPackageId}
          pendingOrderNumber={pendingOrderNumber}
          playerId={playerId}
          zoneId={zoneId}
          checkingPreviousOrder={checkingPreviousOrder}
          submitting={submitting}
          canCheckout={canCheckout}
          error={error}
          onSelectPackage={(packageId) => {
            setSelectedPackageId(packageId);
            setError('');
          }}
          onPlayerIdChange={setPlayerId}
          onZoneIdChange={setZoneId}
          onCheckout={() => void handleCheckout()}
        />

        <HowItWorks />
      </div>

      <StoreFooter />
    </main>
    </>
  );
}
