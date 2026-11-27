import type { AdminOrder } from '../types';
import type { PackageRecord } from '../types';
import { formatCurrency, getStatusClass } from '../formatters';
import { packageNameForGame } from '@/lib/gamePackages';
import { AlertTriangle, Pencil, Trash2, X } from 'lucide-react';
import { Fragment, useState, type FormEvent } from 'react';

type OrderUpdate = {
  player_id: string;
  zone_id: string;
  package_id: number;
  payment_status: AdminOrder['payment_status'];
  delivery_status: AdminOrder['delivery_status'];
};

type PendingConfirmation =
  | { action: 'delete'; order: AdminOrder }
  | { action: 'edit'; order: AdminOrder; payload: OrderUpdate };

interface OrderTableProps {
  orders: AdminOrder[];
  onRetry: (orderId: number, orderNumber: string) => void;
  onDelete: (orderNumber: string) => void;
  onEdit: (orderNumber: string, payload: OrderUpdate) => void;
  packages: PackageRecord[];
  busy: boolean;
}

export default function OrderTable({ orders, onRetry, onDelete, onEdit, packages, busy }: OrderTableProps) {
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);

  const submitEdit = (event: FormEvent<HTMLFormElement>, order: AdminOrder) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPendingConfirmation({
      action: 'edit',
      order,
      payload: {
        player_id: String(form.get('player_id') ?? '').trim(),
        zone_id: String(form.get('zone_id') ?? '').trim(),
        package_id: Number(form.get('package_id')),
        payment_status: String(form.get('payment_status')) as AdminOrder['payment_status'],
        delivery_status: String(form.get('delivery_status')) as AdminOrder['delivery_status'],
      },
    });
  };

  const confirmPendingAction = () => {
    if (!pendingConfirmation) return;

    if (pendingConfirmation.action === 'delete') {
      onDelete(pendingConfirmation.order.order_number);
    } else {
      onEdit(pendingConfirmation.order.order_number, pendingConfirmation.payload);
    }

    setPendingConfirmation(null);
  };

  const isDeleteConfirmation = pendingConfirmation?.action === 'delete';

  return (
    <>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Player</th>
              <th>Package</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Delivery</th>
              <th>Created</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <Fragment key={order.id}>
                <tr>
                  <td>
                    <span className="font-bold text-white">{order.order_number}</span>
                    <span className="mt-1 block text-[10px] text-slate-600">{order.package?.game?.name ?? 'Unknown game'}</span>
                  </td>
                  <td className="font-medium text-slate-300">{order.player_id}</td>
                  <td className="text-slate-300">
                    {order.package
                      ? packageNameForGame(order.package.name, order.package.game?.name ?? '')
                      : 'Package unavailable'}
                  </td>
                  <td className="font-bold text-slate-200">
                    {formatCurrency(order.currency === 'USD' ? order.amount_usd : order.amount_khr, order.currency)}
                  </td>
                  <td><span className={`admin-status ${getStatusClass(order.payment_status)}`}>{order.payment_status}</span></td>
                  <td><span className={`admin-status ${getStatusClass(order.delivery_status)}`}>{order.delivery_status}</span></td>
                  <td className="whitespace-nowrap text-xs text-slate-500">{new Date(order.created_at).toLocaleString()}</td>
                  <td>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setEditingOrderId(editingOrderId === order.id ? null : order.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-cyan-200 hover:text-white disabled:opacity-50"
                    >
                      <Pencil size={13} />
                      {editingOrderId === order.id ? 'Cancel' : 'Edit'}
                    </button>
                    {order.payment_status === 'paid' && order.delivery_status === 'failed' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onRetry(order.id, order.order_number)}
                        className="ml-3 text-xs font-bold text-cyan-200 hover:text-white"
                      >
                        Retry
                      </button>
                    )}
                    {order.payment_status !== 'paid' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setPendingConfirmation({ action: 'delete', order })}
                        aria-label={`Delete unpaid order ${order.order_number}`}
                        className="ml-3 inline-flex items-center gap-1 text-xs font-bold text-rose-300 hover:text-rose-200 disabled:opacity-50"
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
                {editingOrderId === order.id && (
                  <tr>
                    <td colSpan={8} className="bg-white/[0.02] p-4">
                      <form onSubmit={(event) => submitEdit(event, order)} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1fr_2fr_1fr_1fr_auto]">
                        <label className="text-xs text-slate-400">Player ID
                          <input name="player_id" required maxLength={100} defaultValue={order.player_id} className="admin-filter-input mt-1 w-full" />
                        </label>
                        <label className="text-xs text-slate-400">Zone ID
                          <input name="zone_id" maxLength={100} defaultValue={order.zone_id ?? ''} className="admin-filter-input mt-1 w-full" />
                        </label>
                        <label className="text-xs text-slate-400">Package
                          <select name="package_id" defaultValue={order.package_id} className="admin-filter-input mt-1 w-full">
                            {packages.map((pkg) => (
                              <option key={pkg.id} value={pkg.id}>
                                {pkg.game.name} - {pkg.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-xs text-slate-400">Payment
                          <select name="payment_status" defaultValue={order.payment_status} className="admin-filter-input mt-1 w-full">
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="failed">Failed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </label>
                        <label className="text-xs text-slate-400">Delivery
                          <select name="delivery_status" defaultValue={order.delivery_status} className="admin-filter-input mt-1 w-full">
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="completed">Completed</option>
                            <option value="failed">Failed</option>
                          </select>
                        </label>
                        <div className="flex items-end gap-2">
                          <button type="submit" disabled={busy} className="admin-small-button">Save</button>
                          <button type="button" disabled={busy} onClick={() => setEditingOrderId(null)} className="admin-small-button">Cancel</button>
                        </div>
                      </form>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!orders.length && <tr><td colSpan={8} className="py-10 text-center text-sm text-slate-500">No matching orders.</td></tr>}
          </tbody>
        </table>
      </div>
      {pendingConfirmation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !busy) setPendingConfirmation(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="order-confirm-title"
            aria-describedby="order-confirm-description"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#101827] shadow-2xl shadow-black/50"
          >
            <div className="flex items-start gap-4 border-b border-white/[0.07] p-6">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${isDeleteConfirmation ? 'bg-rose-400/10 text-rose-300' : 'bg-cyan-300/10 text-cyan-200'}`}>
                {isDeleteConfirmation ? <Trash2 size={20} /> : <Pencil size={20} />}
              </div>
              <div className="min-w-0 flex-1">
                <h2 id="order-confirm-title" className="text-lg font-bold text-white">
                  {isDeleteConfirmation ? 'Delete this order?' : 'Save order changes?'}
                </h2>
                <p className="mt-1 text-sm font-medium text-slate-400">{pendingConfirmation.order.order_number}</p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingConfirmation(null)}
                aria-label="Close confirmation"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>
            <div className="p-6 pt-5">
              <div className="flex gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <AlertTriangle size={17} className={`mt-0.5 shrink-0 ${isDeleteConfirmation ? 'text-rose-300' : 'text-amber-300'}`} />
                <p id="order-confirm-description" className="text-sm leading-6 text-slate-300">
                  {isDeleteConfirmation
                    ? pendingConfirmation.order.payment_status === 'pending'
                      ? 'This permanently removes the order. Its Bakong QR may still be payable, and a later payment may still be processed.'
                      : 'This permanently removes the unpaid order. This action cannot be undone.'
                    : 'This will update the player details, package and total, plus the payment and delivery statuses.'}
                </p>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPendingConfirmation(null)}
                  className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={confirmPendingAction}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${isDeleteConfirmation ? 'bg-rose-500 hover:bg-rose-400 shadow-rose-950/30' : 'bg-cyan-500 hover:bg-cyan-400 shadow-cyan-950/30'}`}
                >
                  {busy ? 'Working...' : isDeleteConfirmation ? 'Delete order' : 'Save changes'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
