import { CircleAlert } from 'lucide-react';

interface CancelOrderDialogProps {
  onKeepPayment: () => void;
  onConfirmCancel: () => void;
}

export default function CancelOrderDialog({
  onKeepPayment,
  onConfirmCancel,
}: CancelOrderDialogProps) {
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/80 px-4 backdrop-blur-sm"
      role="presentation"
      onClick={onKeepPayment}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-order-title"
        aria-describedby="cancel-order-description"
        className="w-full max-w-sm rounded-2xl border border-amber-300/20 bg-[#101827] p-6 shadow-2xl shadow-black/60"
        onClick={(event) => event.stopPropagation()}
      >
        <CircleAlert size={34} className="text-amber-300" />
        <h2 id="cancel-order-title" className="mt-4 text-lg font-black text-white">Cancel this payment?</h2>
        <p id="cancel-order-description" className="mt-2 text-sm leading-6 text-slate-300">
          Only continue if you have not paid. The QR may remain payable until it expires in 15 minutes. If Bakong confirms payment, we will still process your order.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            autoFocus
            onClick={onKeepPayment}
            className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-slate-200 transition hover:bg-white/[0.06]"
          >
            Keep payment
          </button>
          <button
            type="button"
            onClick={onConfirmCancel}
            className="rounded-xl bg-rose-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-rose-400"
          >
            Cancel order
          </button>
        </div>
      </section>
    </div>
  );
}
