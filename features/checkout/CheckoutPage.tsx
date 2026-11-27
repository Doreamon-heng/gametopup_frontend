'use client';

import { Suspense, use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { cancelOrder, checkOrderStatus, getErrorMessage } from '@/lib/api';
import type { OrderStatus } from '@/lib/api';
import CancelOrderDialog from './components/CancelOrderDialog';
import CheckoutOrderDetails from './components/CheckoutOrderDetails';

export default function CheckoutPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent params={params} />
    </Suspense>
  );
}

function CheckoutLoading() {
  return (
    <main className="checkout-v2 checkout-loading">
      <div className="flex items-center gap-3 text-sm font-semibold text-slate-300">
        <Loader2 size={20} className="animate-spin text-cyan-300" />
        Loading your checkout…
      </div>
    </main>
  );
}

function CheckoutContent({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = use(params);
  const [order, setOrder] = useState<OrderStatus | null>(null);
  const [error, setError] = useState('');
  const [canceling, setCanceling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const refreshOrder = useCallback(async () => {
    try {
      const currentOrder = await checkOrderStatus(orderNumber);
      setOrder(currentOrder);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [orderNumber]);

  useEffect(() => {
    let cancelled = false;

    checkOrderStatus(orderNumber)
      .then((currentOrder) => {
        if (!cancelled) {
          setOrder(currentOrder);
          setError('');
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(getErrorMessage(requestError));
      });

    return () => {
      cancelled = true;
    };
  }, [orderNumber]);

  useEffect(() => {
    const pending = order?.payment_status === 'pending';
    const reconcilingRecentCancel = order?.payment_status === 'cancelled'
      && Date.now() < new Date(order.created_at).getTime() + 30 * 60 * 1000;
    if (!pending && !reconcilingRecentCancel && order?.delivery_status !== 'processing') return;

    const interval = window.setInterval(() => void refreshOrder(), 30000);
    const stopReconciliation = reconcilingRecentCancel
      ? window.setTimeout(
        () => window.clearInterval(interval),
        Math.max(0, new Date(order.created_at).getTime() + 30 * 60 * 1000 - Date.now()),
      )
      : undefined;

    return () => {
      window.clearInterval(interval);
      if (stopReconciliation) window.clearTimeout(stopReconciliation);
    };
  }, [order?.payment_status, order?.delivery_status, order?.created_at, refreshOrder]);

  const handleCancel = async () => {
    setCanceling(true);
    setError('');
    try {
      await cancelOrder(orderNumber);
      setOrder((currentOrder) => currentOrder
        ? { ...currentOrder, payment_status: 'cancelled', verification_message: null }
        : currentOrder);
      await refreshOrder();
    } catch (requestError) {
      await refreshOrder();
      setError(getErrorMessage(requestError));
    } finally {
      setCanceling(false);
    }
  };

  return (
    <main className="checkout-v2">
      {showCancelDialog && (
        <CancelOrderDialog
          onKeepPayment={() => setShowCancelDialog(false)}
          onConfirmCancel={() => {
            setShowCancelDialog(false);
            void handleCancel();
          }}
        />
      )}
      <header className="checkout-v2-header">
        <Link href="/" className="checkout-v2-brand">NEXUS<span>.</span></Link>
        <Link href="/"><ArrowLeft size={15} /> Back to store</Link>
      </header>
      <div className="checkout-v2-wrap">
        <div className="checkout-v2-title">
          <span>SECURE ORDER CHECKOUT</span>
          <h1>Complete your payment</h1>
          <p>Scan your KHQR with a Bakong enabled banking app.</p>
        </div>
        <section className="checkout-v2-card">
          <div className="checkout-v2-summary">
            <CheckoutOrderDetails
              order={order}
              error={error}
              canceling={canceling}
              onRetry={() => void refreshOrder()}
              onRequestCancel={() => setShowCancelDialog(true)}
            />
          </div>
        </section>
        <p className="checkout-v2-footnote"><ShieldCheck size={14} /> Your payment is verified securely by Bakong.</p>
      </div>
    </main>
  );
}
