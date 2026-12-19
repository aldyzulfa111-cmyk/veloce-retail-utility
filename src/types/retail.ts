export type UserRole = 'kasir' | 'manajer';

export type NavSection =
  | 'pos'
  | 'inventaris'
  | 'riwayat'
  | 'ringkasan'
  | 'kasir'
  | 'promo';

export type PromoDiscountType = 'persen' | 'nominal';

export interface PromoEvent {
  id: string;
  name: string;
  discountType: PromoDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface PromoEventInput {
  name: string;
  discountType: PromoDiscountType;
  discountValue: number;
  startDate: string;
  endDate: string;
}

export type PartCategory =
  | 'Semua'
  | 'Drivetrain'
  | 'Pengereman'
  | 'Ban & Velg'
  | 'Kokpit & Sadel'
  | 'Aksesoris';

export type StockStatus = 'Aman' | 'Menipis' | 'Habis';

export type PartIllustrationKind =
  | 'chain'
  | 'cassette'
  | 'derailleur'
  | 'brake-pad'
  | 'disc-rotor'
  | 'hydraulic-lever'
  | 'tire'
  | 'inner-tube'
  | 'rim'
  | 'saddle'
  | 'grip'
  | 'pedal'
  | 'bottom-bracket'
  | 'headlight'
  | 'bottle-cage'
  | 'pump';

export interface SparePart {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: Exclude<PartCategory, 'Semua'>;
  unit: string;
  rackLocation: string;
  hargaJual: number;
  hargaModal: number;
  supplierName: string;
  stock: number;
  minStock: number;
  illustration: PartIllustrationKind;
  specNote: string;
}

export interface CartItem {
  partId: string;
  sku: string;
  name: string;
  unit: string;
  hargaJual: number;
  hargaModal: number;
  quantity: number;
  maxStock: number;
  illustration: PartIllustrationKind;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  bikeNote: string;
  isMember: boolean;
}

export interface Cashier {
  id: string;
  code: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

export interface CashierInput {
  name: string;
  code: string;
  role: UserRole;
}

export type PaymentMethod = 'Tunai' | 'QRIS' | 'Debit / EDC' | 'Transfer Bank';

export type TransactionStatus = 'Selesai' | 'Void';

export interface TransactionItem {
  partId: string;
  sku: string;
  name: string;
  quantity: number;
  hargaJual: number;
  hargaModal: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  invoiceNumber: string;
  timestamp: string;
  cashierName: string;
  customerId: string;
  customerName: string;
  items: TransactionItem[];
  subtotal: number;
  jasaPasang: number;
  diskon: number;
  promoEventName?: string;
  promoEventDiscount?: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeAmount: number;
  paymentReference?: string;
  status: TransactionStatus;
  voidReason?: string;
}

export interface StockAdjustmentLog {
  id: string;
  partId: string;
  partName: string;
  sku: string;
  delta: number;
  newStock: number;
  reason: string;
  actorRole: UserRole;
  timestamp: string;
}
