import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { StockStatus, TransactionStatus } from '../types/retail';

interface StockStatusBadgeProps {
  status: StockStatus;
  stockCount?: number;
}

export function StockStatusBadge({ status, stockCount }: StockStatusBadgeProps) {
  if (status === 'Aman') {
    return (
      <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#DDF3E6] text-[#12623A] text-sm font-semibold whitespace-nowrap shrink-0 tnum">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Aman{typeof stockCount === 'number' ? ` (${stockCount})` : ''}</span>
      </span>
    );
  }

  if (status === 'Menipis') {
    return (
      <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#FFF1D6] text-[#714400] text-sm font-semibold whitespace-nowrap shrink-0 tnum">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Menipis{typeof stockCount === 'number' ? ` (${stockCount})` : ''}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#FDE8E7] text-[#9E1B16] text-sm font-semibold whitespace-nowrap shrink-0 tnum">
      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Habis{typeof stockCount === 'number' ? ` (${stockCount})` : ''}</span>
    </span>
  );
}

interface TransactionStatusBadgeProps {
  status: TransactionStatus;
}

export function TransactionStatusBadge({ status }: TransactionStatusBadgeProps) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#DDF3E6] text-[#12623A] text-sm font-semibold whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Selesai</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] bg-[#FDE8E7] text-[#9E1B16] text-sm font-semibold whitespace-nowrap shrink-0">
      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Void</span>
    </span>
  );
}
