import { AlertTriangle, X, XCircle } from 'lucide-react';

export interface StockAlertToast {
  id: string;
  partId: string;
  variant: 'warning' | 'danger';
  title: string;
  message: string;
  sku: string;
}

interface StockToastContainerProps {
  toasts: StockAlertToast[];
  onDismiss: (id: string) => void;
}

export function StockToastContainer({ toasts, onDismiss }: StockToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi batas stok"
      className="fixed top-4 right-4 z-[60] flex flex-col gap-3 w-[calc(100vw-2rem)] max-w-[400px] pointer-events-none"
    >
      {toasts.map((toast) => {
        const isDanger = toast.variant === 'danger';
        return (
          <div
            key={toast.id}
            role="alert"
            className={`pointer-events-auto rounded-[10px] border p-3.5 pl-4 floating-surface flex items-start gap-3 ${
              isDanger
                ? 'bg-[#FDE8E7] border-[#9E1B16] text-[#9E1B16]'
                : 'bg-[#FFF1D6] border-[#714400] text-[#714400]'
            }`}
          >
            {isDanger ? (
              <XCircle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
            )}

            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="text-base font-bold leading-snug">{toast.title}</div>
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
              <div className="text-sm font-semibold tnum opacity-90 pt-0.5">
                SKU: {toast.sku}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className={`min-w-[48px] min-h-[48px] -my-1.5 -mr-1.5 flex items-center justify-center rounded-[10px] transition-colors shrink-0 ${
                isDanger ? 'hover:bg-[#fbd5d3]' : 'hover:bg-[#ffe5b4]'
              }`}
              aria-label={`Tutup notifikasi ${toast.sku}`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
