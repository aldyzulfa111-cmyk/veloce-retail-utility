import type { StockStatus } from '../types/retail';

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const abs = Math.round(Math.abs(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return `${isNegative ? '-Rp ' : 'Rp '}${formatted}`;
}

export function getStockStatus(stock: number, minStock: number): StockStatus {
  if (stock <= 0) return 'Habis';
  if (stock <= minStock) return 'Menipis';
  return 'Aman';
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeOnly(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function calculateMarginPercent(hargaJual: number, hargaModal: number): number {
  if (hargaJual <= 0) return 0;
  return Math.round(((hargaJual - hargaModal) / hargaJual) * 100);
}
