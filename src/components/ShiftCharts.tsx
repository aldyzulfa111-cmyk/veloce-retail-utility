import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PartCategory, SparePart, Transaction } from '../types/retail';
import { formatRupiah } from '../utils/format';

interface ShiftChartsProps {
  parts: SparePart[];
  transactions: Transaction[];
}

interface DailyPoint {
  dateKey: string;
  label: string;
  revenue: number;
  trxCount: number;
  isToday: boolean;
}

interface CategoryPoint {
  category: Exclude<PartCategory, 'Semua'>;
  revenue: number;
  units: number;
  sharePct: number;
}

const ALL_CATEGORIES: Array<Exclude<PartCategory, 'Semua'>> = [
  'Drivetrain',
  'Pengereman',
  'Ban & Velg',
  'Kokpit & Sadel',
  'Aksesoris',
];

// Realistic 6-day historical shop baseline prior to today's live shift
const BASELINE_OFFSETS: Array<{ daysAgo: number; revenue: number; trxCount: number }> = [
  { daysAgo: 6, revenue: 1420000, trxCount: 6 },
  { daysAgo: 5, revenue: 2150000, trxCount: 9 },
  { daysAgo: 4, revenue: 2680000, trxCount: 11 },
  { daysAgo: 3, revenue: 1310000, trxCount: 5 },
  { daysAgo: 2, revenue: 1790000, trxCount: 7 },
  { daysAgo: 1, revenue: 2040000, trxCount: 8 },
];

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatAxisRupiah(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `${Number.isInteger(jt) ? jt : jt.toFixed(1)} jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)} rb`;
  }
  return String(value);
}

function inferCategoryFromSku(sku: string): Exclude<PartCategory, 'Semua'> {
  if (sku.includes('-BRK-')) return 'Pengereman';
  if (sku.includes('-TIR-')) return 'Ban & Velg';
  if (sku.includes('-CKP-')) return 'Kokpit & Sadel';
  if (sku.includes('-AKS-')) return 'Aksesoris';
  return 'Drivetrain';
}

export function ShiftCharts({ parts, transactions }: ShiftChartsProps) {
  const [trendMetric, setTrendMetric] = useState<'revenue' | 'trxCount'>('revenue');
  const [categoryMetric, setCategoryMetric] = useState<'revenue' | 'units'>('revenue');

  const dailyData = useMemo<DailyPoint[]>(() => {
    const now = new Date();
    const todayKey = toDateKey(now);

    const liveByDate = new Map<string, { revenue: number; trxCount: number }>();
    for (const trx of transactions) {
      if (trx.status !== 'Selesai') continue;
      const key = toDateKey(new Date(trx.timestamp));
      const prev = liveByDate.get(key) ?? { revenue: 0, trxCount: 0 };
      prev.revenue += trx.total;
      prev.trxCount += 1;
      liveByDate.set(key, prev);
    }

    const points: DailyPoint[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateKey = toDateKey(d);
      const isToday = dateKey === todayKey;

      const label = isToday
        ? 'Hari Ini'
        : new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric' }).format(d);

      const baseline = BASELINE_OFFSETS.find((b) => b.daysAgo === i);
      const live = liveByDate.get(dateKey) ?? { revenue: 0, trxCount: 0 };

      points.push({
        dateKey,
        label,
        revenue: isToday ? live.revenue : (baseline?.revenue ?? 0) + live.revenue,
        trxCount: isToday ? live.trxCount : (baseline?.trxCount ?? 0) + live.trxCount,
        isToday,
      });
    }

    return points;
  }, [transactions]);

  const categoryData = useMemo<CategoryPoint[]>(() => {
    const partCategoryMap = new Map<string, Exclude<PartCategory, 'Semua'>>();
    for (const p of parts) {
      partCategoryMap.set(p.id, p.category);
    }

    const totals = new Map<Exclude<PartCategory, 'Semua'>, { revenue: number; units: number }>();
    for (const cat of ALL_CATEGORIES) {
      totals.set(cat, { revenue: 0, units: 0 });
    }

    let grandTotalRevenue = 0;
    for (const trx of transactions) {
      if (trx.status !== 'Selesai') continue;
      for (const item of trx.items) {
        const cat = partCategoryMap.get(item.partId) ?? inferCategoryFromSku(item.sku);
        const entry = totals.get(cat) ?? { revenue: 0, units: 0 };
        entry.revenue += item.subtotal;
        entry.units += item.quantity;
        totals.set(cat, entry);
        grandTotalRevenue += item.subtotal;
      }
    }

    return ALL_CATEGORIES.map((category) => {
      const entry = totals.get(category) ?? { revenue: 0, units: 0 };
      const sharePct =
        grandTotalRevenue > 0 ? Math.round((entry.revenue / grandTotalRevenue) * 100) : 0;
      return {
        category,
        revenue: entry.revenue,
        units: entry.units,
        sharePct,
      };
    }).sort((a, b) =>
      categoryMetric === 'revenue' ? b.revenue - a.revenue : b.units - a.units
    );
  }, [parts, transactions, categoryMetric]);

  const hasCategorySales = categoryData.some((c) => c.revenue > 0 || c.units > 0);
  const topWeekRevenue = useMemo(
    () => dailyData.reduce((sum, d) => sum + d.revenue, 0),
    [dailyData]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Tren Pendapatan Harian */}
      <section className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden flex flex-col">
        <div className="px-5 py-4 bg-[#16324F] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold uppercase tracking-wide">
              Tren Pendapatan Harian (7 Hari)
            </h2>
            <p className="text-sm text-[#AEC9ED] tnum mt-0.5">
              Total 7 hari: {formatRupiah(topWeekRevenue)}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTrendMetric('revenue')}
              className={`min-h-[48px] px-3.5 rounded-[10px] text-sm font-semibold transition-colors whitespace-nowrap ${
                trendMetric === 'revenue'
                  ? 'bg-[#F59A23] text-[#17212B]'
                  : 'bg-[#0E2338] text-[#D2E4FF] border border-[#245477] hover:bg-[#1E4063]'
              }`}
            >
              Omzet (Rp)
            </button>
            <button
              type="button"
              onClick={() => setTrendMetric('trxCount')}
              className={`min-h-[48px] px-3.5 rounded-[10px] text-sm font-semibold transition-colors whitespace-nowrap ${
                trendMetric === 'trxCount'
                  ? 'bg-[#F59A23] text-[#17212B]'
                  : 'bg-[#0E2338] text-[#D2E4FF] border border-[#245477] hover:bg-[#1E4063]'
              }`}
            >
              Transaksi
            </button>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid stroke="#AAB7C4" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#526171', fontSize: 14, fontWeight: 500 }}
                  axisLine={{ stroke: '#AAB7C4' }}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  tickFormatter={(val: number) =>
                    trendMetric === 'revenue' ? formatAxisRupiah(val) : String(val)
                  }
                  tick={{ fill: '#526171', fontSize: 14, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const point = payload[0].payload as DailyPoint;
                    return (
                      <div className="bg-white border border-[#AAB7C4] rounded-[10px] floating-surface px-4 py-3 space-y-1">
                        <div className="text-sm font-bold text-[#16324F]">
                          {point.label} ({point.dateKey})
                        </div>
                        <div className="text-base font-bold text-[#17212B] tnum">
                          {formatRupiah(point.revenue)}
                        </div>
                        <div className="text-sm text-[#526171] tnum">
                          {point.trxCount} transaksi selesai
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={trendMetric}
                  stroke="#16324F"
                  strokeWidth={2.5}
                  fill="#E3EFFF"
                  fillOpacity={0.9}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (typeof cx !== 'number' || typeof cy !== 'number') return <g />;
                    const p = payload as DailyPoint;
                    return (
                      <circle
                        key={p.dateKey}
                        cx={cx}
                        cy={cy}
                        r={p.isToday ? 6 : 4}
                        fill={p.isToday ? '#F59A23' : '#16324F'}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                    );
                  }}
                  activeDot={{ r: 7, fill: '#245477', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-[#E2E7EC] flex flex-wrap items-center justify-between gap-2 text-sm text-[#526171]">
            <span>Titik oranye menandakan pencapaian shift hari ini secara real-time.</span>
            <span className="font-semibold text-[#16324F] tnum">
              Hari ini: {formatRupiah(dailyData[dailyData.length - 1]?.revenue ?? 0)}
            </span>
          </div>
        </div>
      </section>

      {/* Chart 2: Kategori Produk Terlaris */}
      <section className="bg-white border border-[#AAB7C4] rounded-[10px] overflow-hidden flex flex-col">
        <div className="px-5 py-4 bg-[#16324F] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold uppercase tracking-wide">
              Kategori Produk Terlaris
            </h2>
            <p className="text-sm text-[#AEC9ED] mt-0.5">
              Peringkat kategori onderdil dari transaksi selesai
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryMetric('revenue')}
              className={`min-h-[48px] px-3.5 rounded-[10px] text-sm font-semibold transition-colors whitespace-nowrap ${
                categoryMetric === 'revenue'
                  ? 'bg-[#F59A23] text-[#17212B]'
                  : 'bg-[#0E2338] text-[#D2E4FF] border border-[#245477] hover:bg-[#1E4063]'
              }`}
            >
              Penjualan (Rp)
            </button>
            <button
              type="button"
              onClick={() => setCategoryMetric('units')}
              className={`min-h-[48px] px-3.5 rounded-[10px] text-sm font-semibold transition-colors whitespace-nowrap ${
                categoryMetric === 'units'
                  ? 'bg-[#F59A23] text-[#17212B]'
                  : 'bg-[#0E2338] text-[#D2E4FF] border border-[#245477] hover:bg-[#1E4063]'
              }`}
            >
              Unit Terjual
            </button>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-3">
          {!hasCategorySales ? (
            <div className="h-[280px] flex items-center justify-center text-center text-base text-[#526171]">
              Belum ada data penjualan kategori pada shift ini.
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryData}
                  layout="vertical"
                  margin={{ top: 8, right: 20, left: 8, bottom: 4 }}
                >
                  <CartesianGrid stroke="#AAB7C4" strokeDasharray="3 3" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(val: number) =>
                      categoryMetric === 'revenue' ? formatAxisRupiah(val) : String(val)
                    }
                    tick={{ fill: '#526171', fontSize: 14, fontWeight: 500 }}
                    axisLine={{ stroke: '#AAB7C4' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={124}
                    tick={{ fill: '#17212B', fontSize: 14, fontWeight: 600 }}
                    axisLine={{ stroke: '#AAB7C4' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#EDF4FF' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as CategoryPoint;
                      return (
                        <div className="bg-white border border-[#AAB7C4] rounded-[10px] floating-surface px-4 py-3 space-y-1">
                          <div className="text-sm font-bold text-[#16324F]">{item.category}</div>
                          <div className="text-base font-bold text-[#17212B] tnum">
                            {formatRupiah(item.revenue)}
                          </div>
                          <div className="text-sm text-[#526171] tnum">
                            {item.units} unit terjual · {item.sharePct}% kontribusi
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey={categoryMetric} radius={[0, 6, 6, 0]} barSize={28}>
                    {categoryData.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={
                          idx === 0 && (entry.revenue > 0 || entry.units > 0)
                            ? '#F59A23'
                            : idx === 1
                            ? '#16324F'
                            : '#245477'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="pt-2 border-t border-[#E2E7EC] flex flex-wrap items-center justify-between gap-2 text-sm text-[#526171]">
            <span>Kategori teratas disorot dengan aksen oranye Veloce.</span>
            {hasCategorySales && categoryData[0] && (
              <span className="font-semibold text-[#16324F] tnum">
                #1 {categoryData[0].category} ({categoryData[0].sharePct}%)
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
