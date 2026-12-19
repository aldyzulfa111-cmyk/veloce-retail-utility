import {
  BarChart3,
  Bike,
  Boxes,
  History,
  Menu,
  ShieldCheck,
  ShoppingCart,
  Tag,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { Cashier, NavSection, UserRole } from '../types/retail';
import { ActiveCashierPanel } from './ActiveCashierPanel';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  lowStockCount: number;
  cashiers: Cashier[];
  activeCashier: Cashier;
  onSelectCashier: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof ShoppingCart;
}> = [
  { id: 'pos', label: 'Kasir POS', icon: ShoppingCart },
  { id: 'inventaris', label: 'Inventaris Stok', icon: Boxes },
  { id: 'riwayat', label: 'Riwayat Transaksi', icon: History },
  { id: 'ringkasan', label: 'Ringkasan Shift', icon: BarChart3 },
  { id: 'kasir', label: 'Manajemen Kasir', icon: Users },
  { id: 'promo', label: 'Event Promo', icon: Tag },
];

export function Sidebar({
  activeNav,
  onSelectNav,
  role,
  onChangeRole,
  lowStockCount,
  cashiers,
  activeCashier,
  onSelectCashier,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#16324F] text-white select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#245477] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-[10px] bg-[#F59A23] text-[#17212B] flex items-center justify-center shrink-0">
            <Bike className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold leading-tight text-white truncate">
              Veloce Utility
            </div>
            <div className="text-sm font-medium text-[#AEC9ED] truncate">
              Toko Onderdil Sepeda
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden min-w-[48px] min-h-[48px] flex items-center justify-center rounded-[10px] text-white hover:bg-[#245477] transition-colors"
          aria-label="Tutup menu navigasi"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Navigasi utama">
        {NAV_ITEMS.filter(
          (item) => (item.id !== 'kasir' && item.id !== 'promo') || role === 'manajer'
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                onCloseMobile();
              }}
              className={`w-full min-h-[48px] px-3.5 rounded-[10px] flex items-center justify-between gap-3 text-base font-semibold transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#245477] text-white'
                  : 'text-[#D2E4FF] hover:bg-[#1E4063] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'inventaris' && lowStockCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full bg-[#F59A23] text-[#17212B] text-sm font-bold tnum shrink-0">
                  {lowStockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <ActiveCashierPanel
        cashiers={cashiers}
        activeCashier={activeCashier}
        onSelectCashier={onSelectCashier}
      />

      {/* Role Isolation Switcher */}
      <div className="p-4 border-t border-[#245477] space-y-3 shrink-0">
        <div className="text-sm font-semibold text-[#AEC9ED]">Peran Aktif Workstation</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeRole('kasir')}
            className={`min-h-[48px] px-2.5 rounded-[10px] flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors border ${
              role === 'kasir'
                ? 'bg-[#F59A23] text-[#17212B] border-[#F59A23]'
                : 'bg-[#0E2338] text-[#D2E4FF] border-[#245477] hover:bg-[#1E4063]'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kasir</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeRole('manajer')}
            className={`min-h-[48px] px-2.5 rounded-[10px] flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors border ${
              role === 'manajer'
                ? 'bg-[#F59A23] text-[#17212B] border-[#F59A23]'
                : 'bg-[#0E2338] text-[#D2E4FF] border-[#245477] hover:bg-[#1E4063]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Manajer</span>
          </button>
        </div>
        <p className="text-sm text-[#AEC9ED] leading-snug">
          {role === 'kasir'
            ? 'Mode Kasir: Harga modal & data pemasok disembunyikan dari layar.'
            : 'Mode Manajer: Akses penuh harga modal, margin, & pemasok.'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed 240px Left Rail */}
      <aside className="hidden lg:block w-[240px] shrink-0 border-r border-[#AAB7C4]">
        <div className="fixed inset-y-0 left-0 w-[240px] z-20">{navContent}</div>
      </aside>

      {/* Mobile / Tablet Slide-out Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#001D37]/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full z-10 floating-surface">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

interface MobileHeaderProps {
  title: string;
  onOpenMenu: () => void;
  role: UserRole;
}

export function MobileHeader({ title, onOpenMenu, role }: MobileHeaderProps) {
  return (
    <header className="lg:hidden sticky top-0 z-30 bg-[#16324F] text-white h-16 px-4 flex items-center justify-between gap-4 border-b border-[#245477]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="min-w-[48px] min-h-[48px] -ml-2 flex items-center justify-center rounded-[10px] hover:bg-[#245477] transition-colors"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-6 h-6" />
        </button>
        <span className="text-base font-bold truncate">{title}</span>
      </div>
      <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[6px] bg-[#245477] text-white text-sm font-semibold whitespace-nowrap shrink-0">
        {role === 'kasir' ? 'Kasir' : 'Manajer'}
      </span>
    </header>
  );
}
