/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CashierScreen } from './components/CashierScreen';
import { HistoryScreen } from './components/HistoryScreen';
import { InventoryScreen } from './components/InventoryScreen';
import { PaymentModal } from './components/PaymentModal';
import { PosScreen } from './components/PosScreen';
import { PromoEventScreen } from './components/PromoEventScreen';
import { ReceiptDrawer } from './components/ReceiptDrawer';
import { ShiftSummaryScreen } from './components/ShiftSummaryScreen';
import { MobileHeader, Sidebar } from './components/Sidebar';
import { StockToastContainer, type StockAlertToast } from './components/StockToastContainer';
import {
  INITIAL_CASHIERS,
  INITIAL_CUSTOMERS,
  INITIAL_PROMO_EVENTS,
  INITIAL_SPARE_PARTS,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import type {
  CartItem,
  Cashier,
  CashierInput,
  Customer,
  NavSection,
  PaymentMethod,
  PromoEvent,
  PromoEventInput,
  SparePart,
  StockAdjustmentLog,
  StockStatus,
  Transaction,
  UserRole,
} from './types/retail';
import { getStockStatus } from './utils/format';

const STORAGE_KEYS = {
  parts: 'veloce_parts_v1',
  customers: 'veloce_customers_v1',
  transactions: 'veloce_transactions_v1',
  logs: 'veloce_stock_logs_v1',
  role: 'veloce_role_v1',
  cashiers: 'veloce_cashiers_v1',
  activeCashier: 'veloce_active_cashier_v1',
  promoEvents: 'veloce_promo_events_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_TITLES: Record<NavSection, string> = {
  pos: 'Kasir POS',
  inventaris: 'Inventaris Stok',
  riwayat: 'Riwayat Transaksi',
  ringkasan: 'Ringkasan Shift',
  kasir: 'Manajemen Kasir',
  promo: 'Event Promo',
};

function todayKey(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('pos');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [role, setRole] = useState<UserRole>(() =>
    readStorage<UserRole>(STORAGE_KEYS.role, 'kasir')
  );
  const [parts, setParts] = useState<SparePart[]>(() =>
    readStorage<SparePart[]>(STORAGE_KEYS.parts, INITIAL_SPARE_PARTS)
  );
  const [customers, setCustomers] = useState<Customer[]>(() =>
    readStorage<Customer[]>(STORAGE_KEYS.customers, INITIAL_CUSTOMERS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    readStorage<Transaction[]>(STORAGE_KEYS.transactions, INITIAL_TRANSACTIONS)
  );
  const [cashiers, setCashiers] = useState<Cashier[]>(() =>
    readStorage<Cashier[]>(STORAGE_KEYS.cashiers, INITIAL_CASHIERS)
  );
  const [activeCashierId, setActiveCashierId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activeCashier, INITIAL_CASHIERS[0].id)
  );
  const [stockLogs, setStockLogs] = useState<StockAdjustmentLog[]>(() =>
    readStorage<StockAdjustmentLog[]>(STORAGE_KEYS.logs, [])
  );
  const [promoEvents, setPromoEvents] = useState<PromoEvent[]>(() =>
    readStorage<PromoEvent[]>(STORAGE_KEYS.promoEvents, INITIAL_PROMO_EVENTS)
  );
  const [selectedPromoEventId, setSelectedPromoEventId] = useState<string | null>(null);

  // Active POS Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('cust-walkin');
  const [jasaPasang, setJasaPasang] = useState<number>(0);
  const [diskonMode, setDiskonMode] = useState<'nominal' | 'persen'>('nominal');
  const [diskonValue, setDiskonValue] = useState<number>(0);
  const [taxEnabled, setTaxEnabled] = useState(false);
  const [taxRate, setTaxRate] = useState(11);

  // Payment & Receipt Modals
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<{
    transaction: Transaction;
    isJustCompleted: boolean;
  } | null>(null);

  // Inventory filter jump helper
  const [inventoryInitialStatus, setInventoryInitialStatus] = useState<'Semua' | StockStatus>(
    'Semua'
  );
  const [inventoryKey, setInventoryKey] = useState(0);

  // Top-right Stock Alert Toasts
  const [stockToasts, setStockToasts] = useState<StockAlertToast[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.role, JSON.stringify(role));
    } catch {
      // Ignore storage quota errors
    }
  }, [role]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.parts, JSON.stringify(parts));
    } catch {
      // Ignore storage quota errors
    }
  }, [parts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
    } catch {
      // Ignore storage quota errors
    }
  }, [customers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(stockLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [stockLogs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cashiers, JSON.stringify(cashiers));
    } catch {
      // Ignore storage quota errors
    }
  }, [cashiers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.activeCashier,
        JSON.stringify(activeCashierId)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [activeCashierId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.promoEvents, JSON.stringify(promoEvents));
    } catch {
      // Ignore storage quota errors
    }
  }, [promoEvents]);

  const lowStockCount = useMemo(
    () =>
      parts.filter((p) => {
        const st = getStockStatus(p.stock, p.minStock);
        return st === 'Menipis' || st === 'Habis';
      }).length,
    [parts]
  );

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? customers[0],
    [customers, selectedCustomerId]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.hargaJual * item.quantity, 0),
    [cart]
  );
  const discountBase = cartSubtotal + jasaPasang;
  const activeTaxRate = Math.min(100, Math.max(0, taxRate));
  const today = todayKey();
  const todayPromoEvents = useMemo(
    () =>
      promoEvents
        .filter((event) => event.isActive && event.startDate <= today && event.endDate >= today)
        .sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [promoEvents, today]
  );
  const selectedPromoEvent =
    todayPromoEvents.find((event) => event.id === selectedPromoEventId) ?? null;
  const manualDiscount =
    diskonMode === 'persen'
      ? Math.min(
          Math.round((discountBase * Math.min(100, Math.max(0, diskonValue))) / 100),
          discountBase
        )
      : Math.min(Math.max(0, diskonValue), discountBase);
  const promoDiscount = selectedPromoEvent
    ? selectedPromoEvent.discountType === 'persen'
      ? Math.round(
          (discountBase * Math.min(100, Math.max(0, selectedPromoEvent.discountValue))) / 100
        )
      : Math.min(Math.max(0, selectedPromoEvent.discountValue), discountBase)
    : 0;
  const totalDiscount = Math.min(discountBase, promoDiscount + manualDiscount);
  const appliedPromoDiscount = Math.min(promoDiscount, totalDiscount);
  const appliedManualDiscount = totalDiscount - appliedPromoDiscount;
  const discountCapped = promoDiscount + manualDiscount > totalDiscount;
  const totalBeforeTax = Math.max(0, discountBase - totalDiscount);
  const taxAmount = taxEnabled ? Math.round((totalBeforeTax * activeTaxRate) / 100) : 0;
  const cartGrandTotal = totalBeforeTax + taxAmount;
  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const dismissStockToast = useCallback((toastId: string) => {
    const timer = toastTimersRef.current.get(toastId);
    if (timer) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(toastId);
    }
    setStockToasts((prev) => prev.filter((t) => t.id !== toastId));
  }, []);

  const triggerStockThresholdToast = useCallback(
    (part: SparePart, nextQtyInCart: number, reachedLimit?: boolean) => {
      const remainingStock = Math.max(0, part.stock - nextQtyInCart);

      let variant: 'warning' | 'danger' | null = null;
      let title = '';
      let message = '';

      if (reachedLimit || remainingStock <= 0) {
        variant = 'danger';
        title = 'Stok Tersedia Habis';
        message = reachedLimit
          ? `Seluruh stok ${part.name} (${part.stock} ${part.unit}) sudah berada di keranjang.`
          : `Setelah item ini masuk keranjang, sisa stok ${part.name} habis (0 ${part.unit}).`;
      } else if (remainingStock <= part.minStock) {
        variant = 'warning';
        title = 'Stok Mencapai Batas Minimum';
        message = `Sisa stok ${part.name} tinggal ${remainingStock} ${part.unit} (batas min: ${part.minStock}).`;
      }

      if (!variant) return;

      const toastId = `toast-${part.id}-${Date.now()}`;
      const newToast: StockAlertToast = {
        id: toastId,
        partId: part.id,
        variant,
        title,
        message,
        sku: part.sku,
      };

      setStockToasts((prev) => {
        // Clear existing timer for same partId to avoid duplicate stack
        for (const old of prev) {
          if (old.partId === part.id) {
            const oldTimer = toastTimersRef.current.get(old.id);
            if (oldTimer) {
              window.clearTimeout(oldTimer);
              toastTimersRef.current.delete(old.id);
            }
          }
        }
        return [newToast, ...prev.filter((t) => t.partId !== part.id)].slice(0, 3);
      });

      const timer = window.setTimeout(() => {
        setStockToasts((prev) => prev.filter((t) => t.id !== toastId));
        toastTimersRef.current.delete(toastId);
      }, 4500);
      toastTimersRef.current.set(toastId, timer);
    },
    []
  );

  const handleAddToCart = (part: SparePart) => {
    if (part.stock <= 0) {
      triggerStockThresholdToast(part, 0, true);
      return;
    }

    const existing = cart.find((item) => item.partId === part.id);
    if (existing && existing.quantity >= part.stock) {
      triggerStockThresholdToast(part, existing.quantity, true);
      return;
    }

    const nextQty = existing ? existing.quantity + 1 : 1;
    triggerStockThresholdToast(part, nextQty);

    setCart((prev) => {
      const current = prev.find((item) => item.partId === part.id);
      if (current) {
        if (current.quantity >= part.stock) return prev;
        return prev.map((item) =>
          item.partId === part.id
            ? { ...item, quantity: item.quantity + 1, maxStock: part.stock }
            : item
        );
      }
      return [
        ...prev,
        {
          partId: part.id,
          sku: part.sku,
          name: part.name,
          unit: part.unit,
          hargaJual: part.hargaJual,
          hargaModal: part.hargaModal,
          quantity: 1,
          maxStock: part.stock,
          illustration: part.illustration,
        },
      ];
    });
  };

  const handleUpdateCartQty = (partId: string, delta: number) => {
    if (delta > 0) {
      const currentItem = cart.find((item) => item.partId === partId);
      const part = parts.find((p) => p.id === partId);
      if (currentItem && part) {
        if (currentItem.quantity >= part.stock) {
          triggerStockThresholdToast(part, currentItem.quantity, true);
        } else {
          triggerStockThresholdToast(part, Math.min(currentItem.quantity + delta, part.stock));
        }
      }
    }

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.partId !== partId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(nextQty, item.maxStock) };
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const handleRemoveCartItem = (partId: string) => {
    setCart((prev) => prev.filter((item) => item.partId !== partId));
  };

  const handleClearCart = () => {
    setCart([]);
    setJasaPasang(0);
    setDiskonValue(0);
    setDiskonMode('nominal');
    setSelectedPromoEventId(null);
    setTaxEnabled(false);
    setSelectedCustomerId('cust-walkin');
  };

  const handleAddCustomer = (name: string, phone: string, bikeNote: string): Customer => {
    const newCust: Customer = {
      id: `cust-${Date.now()}`,
      name,
      phone,
      bikeNote,
      isMember: true,
    };
    setCustomers((prev) => [...prev, newCust]);
    return newCust;
  };

  const activeCashier = useMemo(() => {
    return (
      cashiers.find((item) => item.id === activeCashierId && item.isActive) ??
      cashiers.find((item) => item.isActive) ??
      INITIAL_CASHIERS[0]
    );
  }, [cashiers, activeCashierId]);

  useEffect(() => {
    if (activeCashierId !== activeCashier.id) {
      setActiveCashierId(activeCashier.id);
    }
  }, [activeCashier, activeCashierId]);

  const handleAddCashier = (input: CashierInput) => {
    const newCashier: Cashier = {
      id: `cashier-${Date.now()}`,
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      role: input.role,
      isActive: true,
    };
    setCashiers((prev) => [...prev, newCashier]);
  };

  const handleUpdateCashier = (id: string, input: CashierInput) => {
    setCashiers((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              code: input.code.trim().toUpperCase(),
              name: input.name.trim(),
              role: input.role,
            }
          : item
      )
    );
  };

  const handleToggleCashier = (id: string) => {
    setCashiers((prev) => {
      const target = prev.find((item) => item.id === id);
      if (!target) return prev;
      const activeCount = prev.filter((item) => item.isActive).length;
      if (target.isActive && (target.id === activeCashier.id || activeCount <= 1)) {
        return prev;
      }
      return prev.map((item) =>
        item.id === id ? { ...item, isActive: !item.isActive } : item
      );
    });
  };

  const handleConfirmPayment = (
    method: PaymentMethod,
    amountPaid: number,
    changeAmount: number,
    paymentReference?: string
  ) => {
    if (cart.length === 0) return;

    const seq = String(transactions.length + 1).padStart(3, '0');
    const invoiceNumber = `INV-261113-${seq}`;

    const newTransaction: Transaction = {
      id: `trx-${Date.now()}`,
      invoiceNumber,
      timestamp: new Date().toISOString(),
      cashierName: activeCashier.name,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      items: cart.map((item) => ({
        partId: item.partId,
        sku: item.sku,
        name: item.name,
        quantity: item.quantity,
        hargaJual: item.hargaJual,
        hargaModal: item.hargaModal,
        subtotal: item.hargaJual * item.quantity,
      })),
      subtotal: cartSubtotal,
      jasaPasang,
      diskon: totalDiscount,
      promoEventName: selectedPromoEvent?.name,
      promoEventDiscount: appliedPromoDiscount,
      taxRate: taxEnabled ? activeTaxRate : 0,
      taxAmount,
      total: cartGrandTotal,
      paymentMethod: method,
      amountPaid,
      changeAmount,
      paymentReference,
      status: 'Selesai',
    };

    // Deduct stock from inventory
    setParts((prevParts) =>
      prevParts.map((part) => {
        const soldItem = cart.find((c) => c.partId === part.id);
        if (!soldItem) return part;
        return { ...part, stock: Math.max(0, part.stock - soldItem.quantity) };
      })
    );

    setTransactions((prev) => [newTransaction, ...prev]);
    handleClearCart();
    setPaymentModalOpen(false);
    setActiveReceipt({ transaction: newTransaction, isJustCompleted: true });
  };

  const handleVoidTransaction = (transactionId: string, reason: string) => {
    const target = transactions.find((t) => t.id === transactionId);
    if (!target || target.status === 'Void') return;

    // Restore stock for voided items
    setParts((prevParts) =>
      prevParts.map((part) => {
        const soldItem = target.items.find((i) => i.partId === part.id);
        if (!soldItem) return part;
        return { ...part, stock: part.stock + soldItem.quantity };
      })
    );

    const updated: Transaction = {
      ...target,
      status: 'Void',
      voidReason: reason,
    };

    setTransactions((prev) => prev.map((t) => (t.id === transactionId ? updated : t)));
    setActiveReceipt((prev) =>
      prev && prev.transaction.id === transactionId
        ? { ...prev, transaction: updated }
        : prev
    );
  };

  const handleAdjustStock = (partId: string, delta: number, reason: string) => {
    setParts((prevParts) =>
      prevParts.map((part) => {
        if (part.id !== partId) return part;
        const nextStock = Math.max(0, part.stock + delta);
        const log: StockAdjustmentLog = {
          id: `log-${Date.now()}`,
          partId: part.id,
          partName: part.name,
          sku: part.sku,
          delta: nextStock - part.stock,
          newStock: nextStock,
          reason,
          actorRole: role,
          timestamp: new Date().toISOString(),
        };
        setStockLogs((prevLogs) => [log, ...prevLogs]);
        return { ...part, stock: nextStock };
      })
    );
  };

  const handleSavePart = (partData: Omit<SparePart, 'id'>, existingId?: string) => {
    if (existingId) {
      setParts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...partData, id: existingId } : p))
      );
    } else {
      const created: SparePart = {
        ...partData,
        id: `part-${Date.now()}`,
      };
      setParts((prev) => [created, ...prev]);
    }
  };

  const handleJumpToLowStock = () => {
    setInventoryInitialStatus('Menipis');
    setInventoryKey((k) => k + 1);
    setActiveNav('inventaris');
  };

  const handleAddPromoEvent = (input: PromoEventInput) => {
    setPromoEvents((prev) => [
      { id: `promo-${Date.now()}`, ...input, isActive: true },
      ...prev,
    ]);
  };

  const handleUpdatePromoEvent = (id: string, input: PromoEventInput) => {
    setPromoEvents((prev) => prev.map((event) => (event.id === id ? { ...event, ...input } : event)));
  };

  const handleTogglePromoEvent = (id: string) => {
    setPromoEvents((prev) =>
      prev.map((event) => (event.id === id ? { ...event, isActive: !event.isActive } : event))
    );
  };

  const handleResetDemoData = () => {
    setParts(INITIAL_SPARE_PARTS);
    setCustomers(INITIAL_CUSTOMERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setCashiers(INITIAL_CASHIERS);
    setPromoEvents(INITIAL_PROMO_EVENTS);
    setActiveCashierId(INITIAL_CASHIERS[0].id);
    setStockLogs([]);
    handleClearCart();
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#17212B] flex flex-col lg:flex-row">
      {/* Persistent Left-Rail Navigation (240px Desktop / Drawer on Mobile & Tablet) */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={(nav) => {
          if (nav === 'inventaris') {
            setInventoryInitialStatus('Semua');
          }
          setActiveNav(nav);
        }}
        role={role}
        onChangeRole={(nextRole) => {
          setRole(nextRole);
          if (nextRole === 'kasir' && (activeNav === 'kasir' || activeNav === 'promo')) {
            setActiveNav('pos');
          }
        }}
        lowStockCount={lowStockCount}
        cashiers={cashiers}
        activeCashier={activeCashier}
        onSelectCashier={setActiveCashierId}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <MobileHeader
          title={NAV_TITLES[activeNav]}
          onOpenMenu={() => setMobileMenuOpen(true)}
          role={role}
        />

        <main className="flex-1 flex flex-col min-h-0">
          {activeNav === 'pos' && (
            <PosScreen
              parts={parts}
              cart={cart}
              customers={customers}
              selectedCustomerId={selectedCustomer.id}
              jasaPasang={jasaPasang}
              diskonMode={diskonMode}
              diskonValue={diskonValue}
              manualDiscount={appliedManualDiscount}
              totalDiscount={totalDiscount}
              promoDiscount={appliedPromoDiscount}
              discountCapped={discountCapped}
              promoEvents={todayPromoEvents}
              selectedPromoEventId={selectedPromoEventId}
              onSelectPromoEvent={setSelectedPromoEventId}
              onSelectCustomer={setSelectedCustomerId}
              onAddCustomer={handleAddCustomer}
              onAddToCart={handleAddToCart}
              onUpdateCartQty={handleUpdateCartQty}
              onRemoveCartItem={handleRemoveCartItem}
              onClearCart={handleClearCart}
              onSetJasaPasang={setJasaPasang}
              onSetDiskonMode={(mode) => {
                setDiskonMode(mode);
                setDiskonValue(0);
              }}
              onSetDiskonValue={setDiskonValue}
              onOpenPayment={() => setPaymentModalOpen(true)}
            />
          )}

          {activeNav === 'inventaris' && (
            <InventoryScreen
              key={inventoryKey}
              parts={parts}
              role={role}
              logs={stockLogs}
              initialStatusFilter={inventoryInitialStatus}
              onAdjustStock={handleAdjustStock}
              onSavePart={handleSavePart}
            />
          )}

          {activeNav === 'riwayat' && (
            <HistoryScreen
              transactions={transactions}
              onSelectTransaction={(trx) =>
                setActiveReceipt({ transaction: trx, isJustCompleted: false })
              }
            />
          )}

          {activeNav === 'ringkasan' && (
            <ShiftSummaryScreen
              parts={parts}
              transactions={transactions}
              cashiers={cashiers}
              role={role}
              onJumpToLowStock={handleJumpToLowStock}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activeNav === 'promo' && role === 'manajer' && (
            <PromoEventScreen
              events={promoEvents}
              onAddEvent={handleAddPromoEvent}
              onUpdateEvent={handleUpdatePromoEvent}
              onToggleEvent={handleTogglePromoEvent}
            />
          )}

          {activeNav === 'kasir' && role === 'manajer' && (
            <CashierScreen
              cashiers={cashiers}
              activeCashierId={activeCashier.id}
              onAddCashier={handleAddCashier}
              onUpdateCashier={handleUpdateCashier}
              onToggleCashier={handleToggleCashier}
            />
          )}
        </main>
      </div>

      {/* Payment Checkout Modal */}
      {paymentModalOpen && (
        <PaymentModal
          totalAmount={cartGrandTotal}
          subtotalBeforeTax={totalBeforeTax}
          taxEnabled={taxEnabled}
          taxRate={activeTaxRate}
          taxAmount={taxAmount}
          onToggleTax={setTaxEnabled}
          onChangeTaxRate={setTaxRate}
          itemCount={cartItemCount}
          customerName={selectedCustomer.name}
          onClose={() => setPaymentModalOpen(false)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      {/* Slide-out Transaction Receipt Sheet */}
      {activeReceipt && (
        <ReceiptDrawer
          transaction={activeReceipt.transaction}
          role={role}
          isJustCompleted={activeReceipt.isJustCompleted}
          onClose={() => setActiveReceipt(null)}
          onVoidTransaction={handleVoidTransaction}
          onStartNewTransaction={() => setActiveReceipt(null)}
        />
      )}

      {/* Top-Right Stock Warning / Out-of-Stock Toasts */}
      <StockToastContainer toasts={stockToasts} onDismiss={dismissStockToast} />
    </div>
  );
}
