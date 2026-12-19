import type { Cashier, Transaction, UserRole } from '../types/retail';
import { formatRupiah } from '../utils/format';

export interface CashierPerformanceRow {
  key: string;
  name: string;
  code: string | null;
  role: UserRole | null;
  completedCount: number;
  revenue: number;
  averageBasket: number;
  voidCount: number;
  isTop: boolean;
}

export interface CashierPerformanceTotal {
  completedCount: number;
  revenue: number;
  averageBasket: number;
  voidCount: number;
}

interface CashierStats {
  count: number;
  revenue: number;
  voidCount: number;
}

function makeRow(
  key: string,
  name: string,
  code: string | null,
  role: UserRole | null,
  stats: CashierStats | undefined
): CashierPerformanceRow {
  const completedCount = stats?.count ?? 0;
  const revenue = stats?.revenue ?? 0;

  return {
    key,
    name,
    code,
    role,
    completedCount,
    revenue,
    averageBasket: completedCount > 0 ? revenue / completedCount : 0,
    voidCount: stats?.voidCount ?? 0,
    isTop: false,
  };
}

export function buildCashierPerformance(
  cashiers: Cashier[],
  transactions: Transaction[]
): { rows: CashierPerformanceRow[]; total: CashierPerformanceTotal } {
  const statsByName = new Map<string, CashierStats>();

  for (const trx of transactions) {
    const key = trx.cashierName.trim().toLowerCase();
    const entry = statsByName.get(key) ?? { count: 0, revenue: 0, voidCount: 0 };
    if (trx.status === 'Selesai') {
      entry.count += 1;
      entry.revenue += trx.total;
    } else if (trx.status === 'Void') {
      entry.voidCount += 1;
    }
    statsByName.set(key, entry);
  }

  const rows: CashierPerformanceRow[] = [];
  const consumedNames = new Set<string>();

  for (const cashier of cashiers) {
    const key = cashier.name.trim().toLowerCase();
    const duplicateName = consumedNames.has(key);
    const stats = duplicateName ? undefined : statsByName.get(key);

    if (!cashier.isActive && !stats) continue;
    if (!duplicateName) consumedNames.add(key);

    rows.push(makeRow(cashier.id, cashier.name, cashier.code, cashier.role, stats));
  }

  for (const [key, stats] of statsByName) {
    if (consumedNames.has(key)) continue;
    const displayName =
      transactions.find((trx) => trx.cashierName.trim().toLowerCase() === key)?.cashierName.trim() ??
      key;
    rows.push(makeRow(`name:${key}`, displayName, null, null, stats));
  }

  rows.sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, 'id'));

  if (rows.length > 0 && rows[0].revenue > 0) {
    rows[0].isTop = true;
  }

  const total = rows.reduce<CashierPerformanceTotal>(
    (acc, row) => ({
      completedCount: acc.completedCount + row.completedCount,
      revenue: acc.revenue + row.revenue,
      averageBasket: 0,
      voidCount: acc.voidCount + row.voidCount,
    }),
    { completedCount: 0, revenue: 0, averageBasket: 0, voidCount: 0 }
  );

  total.averageBasket = total.completedCount > 0 ? total.revenue / total.completedCount : 0;

  return { rows, total };
}

interface CashierPerformanceTableProps {
  rows: CashierPerformanceRow[];
  total: CashierPerformanceTotal;
}

function roleLabel(role: UserRole | null): string {
  if (!role) return '';
  return role === 'manajer' ? 'Manajer' : 'Kasir';
}

export function CashierPerformanceTable({ rows, total }: CashierPerformanceTableProps) {
  return (
    <div className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden">
      <div className="px-5 py-4 bg-[#16324F] text-white flex items-center justify-between gap-3">
        <h2 className="text-base font-bold">Performa per Kasir</h2>
        <span className="text-sm text-[#AEC9ED] tnum">
          {rows.length} kasir direkap
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="bg-[#F5F7FA] border-b border-[#AAB7C4]">
              <th className="py-3 px-4 text-sm font-semibold text-[#526171]">Kasir</th>
              <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">Selesai</th>
              <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">Omzet</th>
              <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">
                Rata-rata
              </th>
              <th className="py-3 px-4 text-sm font-semibold text-[#526171] text-right">Void</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#AAB7C4]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 px-4 text-center text-base text-[#526171]">
                  Belum ada kasir aktif maupun transaksi untuk direkap.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.key} className="hover:bg-[#F5F7FA] transition-colors">
                  <td className="py-3 px-4 align-middle">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-semibold text-[#17212B]">{row.name}</span>
                      {row.isTop && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E3EFFF] text-[#16324F] text-sm font-semibold">
                          Omzet tertinggi
                        </span>
                      )}
                    </div>
                    {row.code && (
                      <div className="text-sm text-[#526171] tnum mt-0.5">
                        {row.code}
                        {row.role ? ` · ${roleLabel(row.role)}` : ''}
                      </div>
                    )}
                    {!row.code && (
                      <div className="text-sm text-[#526171] mt-0.5">Nama dari transaksi</div>
                    )}
                  </td>
                  <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base text-[#17212B] tnum">
                    {row.completedCount}
                  </td>
                  <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base font-semibold text-[#16324F] tnum">
                    {formatRupiah(row.revenue)}
                  </td>
                  <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base text-[#17212B] tnum">
                    {formatRupiah(row.averageBasket)}
                  </td>
                  <td className="py-3 px-4 align-middle text-right whitespace-nowrap text-base tnum">
                    <span className={row.voidCount > 0 ? 'text-[#9E1B16] font-semibold' : 'text-[#526171]'}>
                      {row.voidCount}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="bg-[#F5F7FA] border-t border-[#AAB7C4]">
                <td className="py-3 px-4 text-base font-bold text-[#16324F]">Total</td>
                <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                  {total.completedCount}
                </td>
                <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                  {formatRupiah(total.revenue)}
                </td>
                <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                  {formatRupiah(total.averageBasket)}
                </td>
                <td className="py-3 px-4 text-right text-base font-bold text-[#16324F] tnum">
                  {total.voidCount}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
