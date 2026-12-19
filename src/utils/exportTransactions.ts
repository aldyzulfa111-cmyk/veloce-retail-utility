import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Transaction, UserRole } from '../types/retail';
import { formatDateTime, formatRupiah } from './format';

export type ExportScope = 'all' | 'completed';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function getFileDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function filterByScope(transactions: Transaction[], scope: ExportScope): Transaction[] {
  if (scope === 'completed') {
    return transactions.filter((t) => t.status === 'Selesai');
  }
  return transactions;
}

function getTransactionCost(trx: Transaction): number {
  return trx.items.reduce((sum, item) => sum + item.hargaModal * item.quantity, 0);
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  role: UserRole,
  scope: ExportScope = 'all'
): number {
  const rows = filterByScope(transactions, scope);
  const isManager = role === 'manajer';

  const baseHeaders = [
    'No. Invoice',
    'Waktu Transaksi',
    'Kasir',
    'Pelanggan',
    'Status',
    'Metode Pembayaran',
    'Rincian Onderdil',
    'Jumlah Unit',
    'Subtotal (Rp)',
    'Jasa Pasang (Rp)',
    'Diskon (Rp)',
    'Pajak (Rp)',
    'Total (Rp)',
  ];

  const managerHeaders = isManager
    ? ['Total Modal (Rp)', 'Laba Kotor (Rp)', 'Margin (%)']
    : [];

  const tailHeaders = ['Dibayar (Rp)', 'Kembalian (Rp)', 'Alasan Void'];
  const headers = [...baseHeaders, ...managerHeaders, ...tailHeaders];

  const csvLines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const trx of rows) {
    const itemSummary = trx.items
      .map((i) => `${i.name} (${i.quantity}x)`)
      .join('; ');
    const unitCount = trx.items.reduce((sum, i) => sum + i.quantity, 0);

    const baseCells: Array<string | number> = [
      trx.invoiceNumber,
      formatDateTime(trx.timestamp),
      trx.cashierName,
      trx.customerName,
      trx.status,
      trx.paymentMethod,
      itemSummary,
      unitCount,
      trx.subtotal,
      trx.jasaPasang,
      trx.diskon,
      trx.taxAmount ?? 0,
      trx.total,
    ];

    let managerCells: Array<string | number> = [];
    if (isManager) {
      const modal = trx.status === 'Selesai' ? getTransactionCost(trx) : 0;
      const profit = trx.status === 'Selesai' ? trx.total - modal : 0;
      const marginPct =
        trx.status === 'Selesai' && trx.total > 0
          ? Math.round((profit / trx.total) * 100)
          : 0;
      managerCells = [modal, profit, marginPct];
    }

    const tailCells: Array<string | number> = [
      trx.amountPaid,
      trx.changeAmount,
      trx.voidReason ?? '-',
    ];

    csvLines.push([...baseCells, ...managerCells, ...tailCells].map(escapeCsvCell).join(','));
  }

  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `laporan-transaksi-veloce-${getFileDateStamp()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return rows.length;
}

export function exportTransactionsToPdf(
  transactions: Transaction[],
  role: UserRole,
  scope: ExportScope = 'all'
): number {
  const rows = filterByScope(transactions, scope);
  const isManager = role === 'manajer';

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Primary Navy Header Banner (#16324F)
  doc.setFillColor(22, 50, 79);
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('VELOCE RETAIL UTILITY — LAPORAN RIWAYAT TRANSAKSI', 14, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(174, 201, 237);
  const scopeLabel =
    scope === 'completed' ? 'Filter: Transaksi Selesai Saja' : 'Filter: Semua Transaksi';
  const roleLabel = isManager ? 'Laporan Manajerial Lengkap' : 'Laporan Shift Kasir';
  doc.text(
    `Toko Onderdil Sepeda · ${roleLabel} · ${scopeLabel} · Dicetak: ${formatDateTime(
      new Date().toISOString()
    )}`,
    14,
    19
  );

  // Summary Metrics Strip
  const completed = rows.filter((t) => t.status === 'Selesai');
  const voided = rows.filter((t) => t.status === 'Void');
  const totalRevenue = completed.reduce((s, t) => s + t.total, 0);
  const totalJasa = completed.reduce((s, t) => s + t.jasaPasang, 0);
  const totalTax = completed.reduce((s, t) => s + (t.taxAmount ?? 0), 0);
  const totalCost = completed.reduce((s, t) => s + getTransactionCost(t), 0);
  const grossProfit = totalRevenue - totalCost;
  const marginPct = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 100) : 0;

  doc.setDrawColor(170, 183, 196);
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(14, 31, pageWidth - 28, 16, 2, 2, 'FD');

  doc.setTextColor(23, 33, 43);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);

  doc.text(`Transaksi Selesai: ${completed.length} (Void: ${voided.length})`, 18, 37.5);
  doc.text(`Omzet Bersih: ${formatRupiah(totalRevenue)}`, 86, 37.5);
  doc.text(`Jasa Pasang: ${formatRupiah(totalJasa)}`, 154, 37.5);

  if (isManager) {
    doc.setTextColor(18, 98, 58);
    doc.text(
      `Laba Kotor: ${formatRupiah(grossProfit)} (Margin ${marginPct}%)`,
      214,
      37.5
    );
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(82, 97, 113);
  doc.text(
    `Total baris data diekspor: ${rows.length} transaksi` +
      (totalTax > 0 ? ` · PPN terkumpul: ${formatRupiah(totalTax)}` : ''),
    18,
    43.5
  );

  // Table Headers & Body
  const headRow = [
    'No. Invoice',
    'Waktu',
    'Kasir',
    'Pelanggan',
    'Metode',
    'Item',
    'Subtotal',
    'Jasa/Diskon',
    'Total',
    ...(isManager ? ['Modal', 'Laba Kotor'] : []),
    'Status',
  ];

  const bodyRows = rows.map((trx) => {
    const itemCount = trx.items.reduce((s, i) => s + i.quantity, 0);
    const itemsText = trx.items.map((i) => `${i.name} (${i.quantity}x)`).join(', ');
    const adjustmentParts: string[] = [];
    if (trx.jasaPasang > 0) adjustmentParts.push(`+${formatRupiah(trx.jasaPasang)}`);
    if (trx.diskon > 0) adjustmentParts.push(`-${formatRupiah(trx.diskon)}`);
    if (trx.taxAmount > 0) adjustmentParts.push(`+PPN ${formatRupiah(trx.taxAmount)}`);
    const adjustmentText = adjustmentParts.length > 0 ? adjustmentParts.join(' / ') : '-';

    const modal = trx.status === 'Selesai' ? getTransactionCost(trx) : 0;
    const profit = trx.status === 'Selesai' ? trx.total - modal : 0;

    return [
      trx.invoiceNumber,
      formatDateTime(trx.timestamp),
      trx.cashierName,
      trx.customerName,
      trx.paymentMethod,
      `${itemCount} pcs: ${itemsText}`,
      formatRupiah(trx.subtotal),
      adjustmentText,
      formatRupiah(trx.total),
      ...(isManager ? [formatRupiah(modal), formatRupiah(profit)] : []),
      trx.status,
    ];
  });

  autoTable(doc, {
    startY: 52,
    head: [headRow],
    body: bodyRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      textColor: [23, 33, 43],
      lineColor: [170, 183, 196],
      lineWidth: 0.25,
      cellPadding: 2.5,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [22, 50, 79],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: isManager
      ? {
          5: { cellWidth: 52 },
          6: { halign: 'right' },
          7: { halign: 'right' },
          8: { halign: 'right', fontStyle: 'bold' },
          9: { halign: 'right' },
          10: { halign: 'right', fontStyle: 'bold' },
          11: { halign: 'center', fontStyle: 'bold' },
        }
      : {
          5: { cellWidth: 64 },
          6: { halign: 'right' },
          7: { halign: 'right' },
          8: { halign: 'right', fontStyle: 'bold' },
          9: { halign: 'center', fontStyle: 'bold' },
        },
    didParseCell: (data) => {
      const statusColIdx = isManager ? 11 : 9;
      if (data.section === 'body' && data.column.index === statusColIdx) {
        const val = String(data.cell.raw);
        if (val === 'Selesai') {
          data.cell.styles.textColor = [18, 98, 58];
          data.cell.styles.fillColor = [221, 243, 230];
        } else if (val === 'Void') {
          data.cell.styles.textColor = [158, 27, 22];
          data.cell.styles.fillColor = [253, 232, 231];
        }
      }
    },
    didDrawPage: (data) => {
      const totalPages = doc.getNumberOfPages();
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(8.5);
      doc.setTextColor(82, 97, 113);
      doc.text(
        `Veloce Retail Utility — Laporan Riwayat Transaksi`,
        14,
        pageHeight - 8
      );
      doc.text(
        `Halaman ${data.pageNumber} dari ${totalPages}`,
        pageWidth - 14,
        pageHeight - 8,
        { align: 'right' }
      );
    },
  });

  doc.save(`laporan-transaksi-veloce-${getFileDateStamp()}.pdf`);
  return rows.length;
}
