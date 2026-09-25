import type {
  AccountBalance,
  AuditLog,
  Branch,
  BranchStock,
  Capital,
  CashCredit,
  CashCreditRepayment,
  Category,
  CreditSale,
  Customer,
  Expense,
  Notification,
  Product,
  QuickSaleButton,
  Sale,
  SaleReturn,
  StockAddition,
  StockMovement,
  StockRequest,
  StockTransfer,
  Supplier,
  SystemSettings,
  User,
} from '../types';
import { supabase, isSupabaseConfigured } from './supabase';
import { reportError } from '../utils/errorBus';
import * as seed from '../data/seedData';

declare global {
  interface ImportMeta {
    env: Record<string, string | undefined>;
  }
}

export const clearApiTokens = () => {
  // Supabase auth manages the session; no manual token cleanup needed.
};

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const guardConfigured = () => {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
};

// ---------- Direct Supabase writes ----------
const opId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

type PendingOp = {
  id: string;
  mode: 'upsert' | 'delete';
  table: string;
  row?: Record<string, unknown>;
  column?: string;
  value?: unknown;
};

const runOps = async (ops: PendingOp[]) => {
  guardConfigured();
  for (const op of ops) {
    if (op.mode === 'delete') {
      const { error } = await supabase.from(op.table).delete().eq(op.column!, op.value);
      if (error) throw error;
    } else {
      const { error } = await supabase.from(op.table).upsert(op.row!);
      if (error) throw error;
    }
  }
};

/** Verify a username/password pair against the stored hash. */
export const verifyPassword = async (username: string, password: string): Promise<boolean> => {
  guardConfigured();
  const hash = await sha256Hex(password);
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('username', username)
    .eq('password_hash', hash)
    .maybeSingle();
  if (error) throw error;
  return !!data;
};

const ALL_TABLES = [
  'users', 'branches', 'categories', 'suppliers', 'customers', 'products',
  'branch_stock', 'stock_movements', 'sales', 'sale_items', 'sale_returns',
  'stock_transfers', 'transfer_items', 'notifications', 'audit_logs', 'expenses',
  'credit_sales', 'account_balances', 'capitals', 'stock_requests',
  'stock_request_items', 'stock_additions', 'system_settings',
  'cash_credits', 'cash_credit_repayments', 'quick_sale_buttons',
];

/** Delete every row from every table (used by "Reset All Data"). */
export const clearAllData = async () => {
  if (!isSupabaseConfigured) return;
  for (const table of ALL_TABLES) {
    const { error } = await supabase.from(table).delete().neq('id', '__none__');
    if (error) throw error;
  }
};

/** Upload a product image to Supabase Storage and return its public URL. */
export const uploadProductImage = async (file: File, key: string): Promise<string> => {
  guardConfigured();
  const extension = (file.name.split('.').pop() || 'png').replace(/[^a-zA-Z0-9]/g, '');
  const path = `products/${key}-${Date.now()}.${extension}`;
  const { error } = await supabase.storage
    .from('product-images')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;
  const { data } = supabase.storage.from('product-images').getPublicUrl(path);
  return data.publicUrl;
};

/**
 * Backfills product image URLs from files that already exist in the
 * `product-images` bucket for rows whose image_url is empty (e.g. products
 * created before persistence was wired up). Returns the repaired products.
 */
export const backfillProductImages = async (products: Product[]): Promise<Product[]> => {
  if (!isSupabaseConfigured) return [];
  const missing = products.filter((p) => !p.imageUrl);
  if (missing.length === 0) return [];

  const { data, error } = await supabase.storage
    .from('product-images')
    .list('products', { limit: 1000 });
  if (error || !data || data.length === 0) return [];

  const baseUrl = `${String(import.meta.env.VITE_SUPABASE_URL).replace(/\/+$/, '')}/storage/v1/object/public/product-images/`;
  const repaired: Product[] = [];

  for (const product of missing) {
    const match = data.find((file) => file.name.startsWith(`${product.id}-`));
    if (!match) continue;
    const url = `${baseUrl}products/${match.name}`;
    const { error: updateError } = await supabase
      .from('products')
      .update({ image_url: url })
      .eq('id', product.id);
    if (!updateError) {
      repaired.push({ ...product, imageUrl: url });
    }
  }

  return repaired;
};

// ---------- Mappers: app <-> db (snake_case) ----------

const userToDb = (u: User, passwordHash?: string, answerHash?: string) => {
  const row: Record<string, unknown> = {
    id: u.id,
    username: u.username,
    email: u.email || '',
    first_name: u.firstName,
    last_name: u.lastName,
    role: u.role,
    branch_id: u.branchId || null,
    is_active: u.isActive,
    created_at: u.createdAt,
    last_login: u.lastLogin || null,
    avatar: u.avatar || null,
    security_question: u.securityQuestion || null,
  };
  // Only send the hash when it should be updated, never unintentionally wipe it.
  if (passwordHash !== undefined) row.password_hash = passwordHash;
  if (answerHash !== undefined) row.security_answer_hash = answerHash;
  return row;
};

const userFromDb = (u: any): User => ({
  id: String(u.id),
  username: u.username,
  email: u.email || '',
  password: '',
  firstName: u.first_name || '',
  lastName: u.last_name || '',
  role: u.role,
  branchId: u.branch_id || null,
  isActive: u.is_active,
  createdAt: u.created_at,
  lastLogin: u.last_login || undefined,
  avatar: u.avatar || undefined,
  securityQuestion: u.security_question || undefined,
});

const branchToDb = (b: Branch) => ({ id: b.id, name: b.name, address: b.address, phone: b.phone, email: b.email, manager: b.manager, is_active: b.isActive, created_at: b.createdAt });
const branchFromDb = (b: any): Branch => ({ id: String(b.id), name: b.name, address: b.address || '', phone: b.phone || '', email: b.email || '', manager: b.manager || '', isActive: b.is_active, createdAt: b.created_at });

const categoryToDb = (c: Category) => ({ id: c.id, name: c.name, description: c.description, is_active: c.isActive });
const categoryFromDb = (c: any): Category => ({ id: String(c.id), name: c.name, description: c.description || '', isActive: c.is_active });

const supplierToDb = (s: Supplier) => ({ id: s.id, name: s.name, contact_person: s.contactPerson, phone: s.phone, email: s.email, address: s.address, is_active: s.isActive, created_at: s.createdAt });
const supplierFromDb = (s: any): Supplier => ({ id: String(s.id), name: s.name, contactPerson: s.contact_person || '', phone: s.phone || '', email: s.email || '', address: s.address || '', isActive: s.is_active, createdAt: s.created_at });

const customerToDb = (c: Customer) => ({ id: c.id, name: c.name, phone: c.phone, email: c.email || null, address: c.address || null, credit_balance: c.creditBalance, total_purchases: c.totalPurchases, created_at: c.createdAt, is_active: c.isActive });
const customerFromDb = (c: any): Customer => ({ id: String(c.id), name: c.name, phone: c.phone || '', email: c.email || undefined, address: c.address || undefined, creditBalance: Number(c.credit_balance || 0), totalPurchases: Number(c.total_purchases || 0), createdAt: c.created_at, isActive: c.is_active });

const productToDb = (p: Product) => ({ id: p.id, name: p.name, sku: p.sku, barcode: p.barcode, category_id: p.categoryId, supplier_id: p.supplierId || null, description: p.description, buying_price: p.buyingPrice, selling_price: p.sellingPrice, vat_percent: p.vatPercent, minimum_stock: p.minimumStock, expiry_date: p.expiryDate || null, image_url: p.imageUrl || null, is_active: p.isActive, created_at: p.createdAt });
const productFromDb = (p: any): Product => ({ id: String(p.id), name: p.name, sku: p.sku, barcode: p.barcode || '', categoryId: String(p.category_id), supplierId: p.supplier_id ? String(p.supplier_id) : '', description: p.description || '', buyingPrice: Number(p.buying_price), sellingPrice: Number(p.selling_price), vatPercent: Number(p.vat_percent || 0), minimumStock: Number(p.minimum_stock || 0), expiryDate: p.expiry_date || undefined, imageUrl: p.image_url || undefined, isActive: p.is_active, createdAt: p.created_at });

const stockToDb = (s: BranchStock) => ({ id: s.id, product_id: s.productId, branch_id: s.branchId, quantity: s.quantity, last_updated: s.lastUpdated });
const stockFromDb = (s: any): BranchStock => ({ id: String(s.id), productId: String(s.product_id), branchId: String(s.branch_id), quantity: Number(s.quantity), lastUpdated: s.last_updated });

const movementToDb = (m: StockMovement) => ({ id: m.id, product_id: m.productId, branch_id: m.branchId, movement_type: m.movementType, quantity: m.quantity, previous_stock: m.previousStock, new_stock: m.newStock, reason: m.reason, user_id: m.userId, reference_id: m.referenceId || null, created_at: m.createdAt });
const movementFromDb = (m: any): StockMovement => ({ id: String(m.id), productId: String(m.product_id), branchId: String(m.branch_id), movementType: m.movement_type, quantity: Number(m.quantity), previousStock: Number(m.previous_stock), newStock: Number(m.new_stock), reason: m.reason || '', userId: String(m.user_id || ''), referenceId: m.reference_id || undefined, createdAt: m.created_at });

const transferToDb = (t: StockTransfer) => ({ id: t.id, from_branch_id: t.fromBranchId, to_branch_id: t.toBranchId, status: t.status, notes: t.notes, created_by: t.createdBy, created_at: t.createdAt, completed_at: t.completedAt || null });
const transferFromDb = (t: any, items: any[] = []): StockTransfer => ({ id: String(t.id), fromBranchId: String(t.from_branch_id), toBranchId: String(t.to_branch_id), status: t.status, notes: t.notes || '', createdBy: String(t.created_by || ''), createdAt: t.created_at, completedAt: t.completed_at || undefined, items: items.map((i) => ({ productId: String(i.product_id), quantity: Number(i.quantity), receivedQuantity: i.received_quantity != null ? Number(i.received_quantity) : undefined })) });

const saleToDb = (s: Sale) => ({ id: s.id, invoice_number: s.invoiceNumber, branch_id: s.branchId, customer_id: s.customerId || null, user_id: s.userId, subtotal: s.subtotal, total_discount: s.totalDiscount, total_vat: s.totalVat, total_amount: s.totalAmount, amount_paid: s.amountPaid, balance: s.balance, payment_method: s.paymentMethod, profit: s.profit, created_at: s.createdAt, is_returned: s.isReturned, return_id: s.returnId || null });
const saleItemToDb = (saleId: string, i: any) => ({ id: i.id, sale_id: saleId, product_id: i.productId, quantity: i.quantity, unit_price: i.unitPrice, discount: i.discount, vat_amount: i.vatAmount, total: i.total });
const saleFromDb = (s: any, items: any[] = []): Sale => ({ id: String(s.id), invoiceNumber: s.invoice_number, branchId: String(s.branch_id), customerId: s.customer_id ? String(s.customer_id) : undefined, userId: String(s.user_id || ''), items: items.map((i) => ({ id: String(i.id), productId: String(i.product_id), quantity: Number(i.quantity), unitPrice: Number(i.unit_price), discount: Number(i.discount || 0), vatAmount: Number(i.vat_amount || 0), total: Number(i.total) })), subtotal: Number(s.subtotal), totalDiscount: Number(s.total_discount || 0), totalVat: Number(s.total_vat || 0), totalAmount: Number(s.total_amount), amountPaid: Number(s.amount_paid), balance: Number(s.balance || 0), paymentMethod: s.payment_method, profit: Number(s.profit || 0), createdAt: s.created_at, isReturned: s.is_returned, returnId: s.return_id || undefined });

const returnToDb = (r: SaleReturn) => ({ id: r.id, sale_id: r.saleId, branch_id: r.branchId, reason: r.reason, total_refund: r.totalRefund, processed_by: r.processedBy, created_at: r.createdAt });

const notificationToDb = (n: Notification) => ({ id: n.id, type: n.type, title: n.title, message: n.message, branch_id: n.branchId || null, is_read: n.isRead, created_at: n.createdAt });
const notificationFromDb = (n: any): Notification => ({ id: String(n.id), type: n.type, title: n.title, message: n.message, branchId: n.branch_id || undefined, isRead: n.is_read, createdAt: n.created_at });

const auditToDb = (a: AuditLog) => ({ id: a.id, action: a.action, module: a.module, description: a.description, user_id: a.userId, branch_id: a.branchId || null, ip_address: a.ipAddress || null, metadata: a.metadata || null, created_at: a.createdAt });
const auditFromDb = (a: any): AuditLog => ({ id: String(a.id), action: a.action, module: a.module, description: a.description, userId: String(a.user_id || ''), branchId: a.branch_id || undefined, ipAddress: a.ip_address || undefined, metadata: a.metadata || undefined, createdAt: a.created_at });
const settingsToDb = (s: SystemSettings) => ({ id: 'settings-1', business_name: s.businessName, business_address: s.businessAddress, business_phone: s.businessPhone, business_email: s.businessEmail, logo_url: s.logoUrl, tax_rate: s.taxRate, currency: s.currency, low_stock_threshold: s.lowStockThreshold, receipt_footer: s.receiptFooter });

const settingsFromDb = (s: any): SystemSettings => ({ businessName: s.business_name, businessAddress: s.business_address || '', businessPhone: s.business_phone || '', businessEmail: s.business_email || '', logoUrl: s.logo_url || '', taxRate: Number(s.tax_rate || 0), currency: s.currency, lowStockThreshold: Number(s.low_stock_threshold || 0), receiptFooter: s.receipt_footer || '' });

const expenseToDb = (e: Expense) => ({ id: e.id, branch_id: e.branchId, category: e.category, description: e.description, amount: e.amount, date: e.date, recorded_by: e.recordedBy || null, created_at: e.createdAt });
const expenseFromDb = (e: any): Expense => ({ id: String(e.id), branchId: String(e.branch_id), category: e.category, description: e.description || '', amount: Number(e.amount), date: e.date, recordedBy: e.recorded_by ? String(e.recorded_by) : '', createdAt: e.created_at });

const creditToDb = (c: CreditSale) => ({ id: c.id, sale_id: c.saleId, customer_id: c.customerId, branch_id: c.branchId, total_amount: c.totalAmount, amount_paid: c.amountPaid, balance: c.balance, due_date: c.dueDate || null, status: c.status, created_at: c.createdAt, updated_at: c.updatedAt });
const creditFromDb = (c: any): CreditSale => ({ id: String(c.id), saleId: String(c.sale_id), customerId: String(c.customer_id), branchId: String(c.branch_id), totalAmount: Number(c.total_amount), amountPaid: Number(c.amount_paid), balance: Number(c.balance), dueDate: c.due_date || undefined, status: c.status, createdAt: c.created_at, updatedAt: c.updated_at });

const balanceToDb = (b: AccountBalance) => ({ id: b.id, branch_id: b.branchId, opening_balance: b.openingBalance, total_sales: b.totalSales, total_expenses: b.totalExpenses, total_received: b.totalReceived, current_balance: b.currentBalance, last_updated: b.lastUpdated });
const balanceFromDb = (b: any): AccountBalance => ({ id: String(b.id), branchId: String(b.branch_id), openingBalance: Number(b.opening_balance), totalSales: Number(b.total_sales), totalExpenses: Number(b.total_expenses), totalReceived: Number(b.total_received), currentBalance: Number(b.current_balance), lastUpdated: b.last_updated });

const capitalToDb = (c: Capital) => ({ id: c.id, branch_id: c.branchId, initial_capital: c.initialCapital, additional_capital: c.additionalCapital, total_capital: c.totalCapital, stock_value: c.stockValue, cash_in_hand: c.cashInHand, last_updated: c.lastUpdated });
const capitalFromDb = (c: any): Capital => ({ id: String(c.id), branchId: String(c.branch_id), initialCapital: Number(c.initial_capital), additionalCapital: Number(c.additional_capital), totalCapital: Number(c.total_capital), stockValue: Number(c.stock_value), cashInHand: Number(c.cash_in_hand), lastUpdated: c.last_updated });

const requestToDb = (r: StockRequest) => ({ id: r.id, request_number: r.requestNumber, branch_id: r.branchId, requested_by: r.requestedBy, total_cost: r.totalCost, status: r.status, notes: r.notes || '', approved_by: r.approvedBy || null, approved_at: r.approvedAt || null, rejection_reason: r.rejectionReason || null, created_at: r.createdAt, updated_at: r.updatedAt });
const requestItemToDb = (requestId: string, i: any) => ({ id: `${requestId}-${i.productId}`, request_id: requestId, product_id: i.productId, requested_quantity: i.requestedQuantity, approved_quantity: i.approvedQuantity ?? null, unit_cost: i.unitCost, total_cost: i.totalCost });
const requestFromDb = (r: any, items: any[] = []): StockRequest => ({ id: String(r.id), requestNumber: r.request_number, branchId: String(r.branch_id), requestedBy: String(r.requested_by || ''), items: items.map((i) => ({ productId: String(i.product_id), requestedQuantity: Number(i.requested_quantity), approvedQuantity: i.approved_quantity != null ? Number(i.approved_quantity) : undefined, unitCost: Number(i.unit_cost), totalCost: Number(i.total_cost) })), totalCost: Number(r.total_cost || 0), status: r.status, notes: r.notes || '', approvedBy: r.approved_by ? String(r.approved_by) : undefined, approvedAt: r.approved_at || undefined, rejectionReason: r.rejection_reason || undefined, createdAt: r.created_at, updatedAt: r.updated_at });

const additionToDb = (a: StockAddition) => ({ id: a.id, request_id: a.requestId, branch_id: a.branchId, added_by: a.addedBy, items: a.items, total_cost: a.totalCost, added_at: a.addedAt });
const additionFromDb = (a: any): StockAddition => ({ id: String(a.id), requestId: String(a.request_id), branchId: String(a.branch_id), addedBy: String(a.added_by || ''), items: a.items || [], totalCost: Number(a.total_cost), addedAt: a.added_at });

const repaymentToDb = (cashCreditId: string, r: CashCreditRepayment) => ({ id: r.id, cash_credit_id: cashCreditId, amount: r.amount, date: r.date, note: r.note || '', recorded_by: r.recordedBy });
const repaymentFromDb = (r: any): CashCreditRepayment => ({ id: String(r.id), amount: Number(r.amount || 0), date: r.date || '', note: r.note || '', recordedBy: r.recorded_by || '' });

const cashCreditToDb = (c: CashCredit) => ({ id: c.id, reference: c.reference, branch_id: c.branchId, recipient_name: c.recipientName, recipient_user_id: c.recipientUserId || null, type: c.type, reason: c.reason, amount: c.amount, amount_repaid: c.amountRepaid, balance: c.balance, status: c.status, date: c.date, due_date: c.dueDate || null, recorded_by: c.recordedBy, created_at: c.createdAt, updated_at: c.updatedAt });
const cashCreditFromDb = (c: any, repayments: CashCreditRepayment[] = []): CashCredit => ({ id: String(c.id), reference: c.reference || c.id, branchId: String(c.branch_id), recipientName: c.recipient_name || '', recipientUserId: c.recipient_user_id ? String(c.recipient_user_id) : undefined, type: c.type, reason: c.reason || '', amount: Number(c.amount || 0), amountRepaid: Number(c.amount_repaid || 0), balance: Number(c.balance || 0), status: c.status, date: c.date || '', dueDate: c.due_date || undefined, repayments, recordedBy: c.recorded_by || '', createdAt: c.created_at, updatedAt: c.updated_at });

const quickButtonToDb = (b: QuickSaleButton) => ({ id: b.id, label: b.label, items: b.items, color: b.color, branch_scope: b.branchScope, is_active: b.isActive, created_by: b.createdBy, created_at: b.createdAt });
const quickButtonFromDb = (b: any): QuickSaleButton => ({ id: String(b.id), label: b.label, items: b.items || [], color: b.color, branchScope: b.branch_scope || 'all', isActive: b.is_active, createdBy: b.created_by || '', createdAt: b.created_at });

// ---------- Seed / bootstrap ----------

export async function bootstrap() {
  if (!isSupabaseConfigured) return;
  try {
    const { data, error } = await supabase.from('branches').select('id').limit(1);
    if (error) throw error;
    if (data && data.length > 0) return;

    const passwordHash = await sha256Hex('1234');
    const seedUsers = seed.users.map((u) => userToDb(u, passwordHash));
    const seedSettings = settingsToDb(seed.defaultSettings);

    await Promise.all([
      supabase.from('system_settings').upsert(seedSettings),
      supabase.from('users').insert(seedUsers),
      supabase.from('branches').insert(seed.branches.map(branchToDb)),
      supabase.from('categories').insert(seed.categories.map(categoryToDb)),
      supabase.from('suppliers').insert(seed.suppliers.map(supplierToDb)),
      supabase.from('customers').insert(seed.customers.map(customerToDb)),
      supabase.from('products').insert(seed.products.map(productToDb)),
      supabase.from('branch_stock').insert(seed.branchStocks.map(stockToDb)),
      supabase.from('sales').insert(seed.sales.map(saleToDb)),
      supabase.from('credit_sales').insert(seed.creditSales.map(creditToDb)),
      supabase.from('expenses').insert(seed.expenses.map(expenseToDb)),
      supabase.from('stock_transfers').insert(seed.stockTransfers.map(transferToDb)),
      supabase.from('notifications').insert(seed.notifications.map(notificationToDb)),
      supabase.from('audit_logs').insert(seed.auditLogs.map(auditToDb)),
      supabase.from('account_balances').insert(seed.accountBalances.map(balanceToDb)),
      supabase.from('capitals').insert(seed.capitals.map(capitalToDb)),
      supabase.from('stock_requests').insert(seed.stockRequests.map(requestToDb)),
      supabase.from('stock_additions').insert(seed.stockAdditions.map(additionToDb)),
      supabase.from('quick_sale_buttons').insert(seed.quickSaleButtons.map(quickButtonToDb)),
      supabase.from('cash_credits').insert(seed.cashCredits.map(cashCreditToDb)),
    ]);

    const saleItems = seed.sales.flatMap((s) => s.items.map((i) => saleItemToDb(s.id, i)));
    const requestItems = seed.stockRequests.flatMap((r) => r.items.map((i) => requestItemToDb(r.id, i)));
    const transferItems = seed.stockTransfers.flatMap((t) => t.items.map((i) => ({ id: `${t.id}-${i.productId}`, transfer_id: t.id, product_id: i.productId, quantity: i.quantity, received_quantity: i.receivedQuantity ?? null })));
    const repayments = seed.cashCredits.flatMap((c) => c.repayments.map((r) => repaymentToDb(c.id, r)));
    if (saleItems.length) await supabase.from('sale_items').insert(saleItems);
    if (requestItems.length) await supabase.from('stock_request_items').insert(requestItems);
    if (transferItems.length) await supabase.from('transfer_items').insert(transferItems);
    if (repayments.length) await supabase.from('cash_credit_repayments').insert(repayments);


  } catch (e) {
    reportError(e, 'Bootstrap');
  }
}

// ---------- API ----------

const fetchAll = async <T>(table: string, mapper: (row: any) => T): Promise<T[]> => {
  guardConfigured();
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw error;
  return (data || []).map(mapper);
};

// Best-effort read: one missing or broken table must never take down
// the whole load. Failures are surfaced as toasts and return [].
const safeRows = async <T>(table: string, mapper: (row: any) => T): Promise<T[]> => {
  try {
    return await fetchAll(table, mapper);
  } catch (e) {
    reportError(e, `Load ${table}`);
    return [];
  }
};

export const api = {
  backfillProductImages,

  async login(username: string, password: string): Promise<User> {
    guardConfigured();
    await bootstrap();
    const name = username.trim().toLowerCase();
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .ilike('username', name)
      .eq('is_active', true)
      .maybeSingle();
    if (error) throw error;
    if (!user) {
      const { data: anyUser } = await supabase
        .from('users')
        .select('is_active')
        .ilike('username', name)
        .maybeSingle();
      if (!anyUser) throw new Error('No account found. Check your username.');
      if (!anyUser.is_active) throw new Error('This account is deactivated. Please contact your administrator.');
      throw new Error('Incorrect password. Please try again.');
    }
    const inputHash = await sha256Hex(password);
    if (inputHash !== user.password_hash) {
      throw new Error('Incorrect password. Please try again.');
    }
    return userFromDb(user);
  },

  async loadAll() {
    const [
      users, branches, categories, suppliers, customers, products, branchStocks,
      stockMovements, sales, stockTransfers, notifications, auditLogs, expenses,
      creditSales, accountBalances, capitals, stockRequests, stockAdditions,
      saleItems, requestItemRows, transferItemRows, quickSaleButtons, cashCreditRows, repaymentRows,
    ] = await Promise.all([
      safeRows('users', userFromDb),
      safeRows('branches', branchFromDb),
      safeRows('categories', categoryFromDb),
      safeRows('suppliers', supplierFromDb),
      safeRows('customers', customerFromDb),
      safeRows('products', productFromDb),
      safeRows('branch_stock', stockFromDb),
      safeRows('stock_movements', movementFromDb),
      safeRows('sales', (r) => r),
      safeRows('stock_transfers', (r) => r),
      safeRows('notifications', notificationFromDb),
      safeRows('audit_logs', auditFromDb),
      safeRows('expenses', expenseFromDb),
      safeRows('credit_sales', creditFromDb),
      safeRows('account_balances', balanceFromDb),
      safeRows('capitals', capitalFromDb),
      safeRows('stock_requests', (r) => r),
      safeRows('stock_additions', additionFromDb),
      safeRows('sale_items', (i) => i),
      safeRows('stock_request_items', (i) => i),
      safeRows('transfer_items', (i) => i),
      safeRows('quick_sale_buttons', quickButtonFromDb),
      safeRows('cash_credits', (r) => r),
      safeRows('cash_credit_repayments', (r) => r),
    ]);

    const salesByItem: Record<string, any[]> = {};
    saleItems.forEach((i) => { (salesByItem[i.sale_id] = salesByItem[i.sale_id] || []).push(i); });
    const requestsByItem: Record<string, any[]> = {};
    requestItemRows.forEach((i) => { (requestsByItem[i.request_id] = requestsByItem[i.request_id] || []).push(i); });
    const transfersByItem: Record<string, any[]> = {};
    transferItemRows.forEach((i) => { (transfersByItem[i.transfer_id] = transfersByItem[i.transfer_id] || []).push(i); });
    const repaymentsByCredit: Record<string, any[]> = {};
    repaymentRows.forEach((i) => { (repaymentsByCredit[i.cash_credit_id] = repaymentsByCredit[i.cash_credit_id] || []).push(i); });

    return {
      users,
      branches,
      categories,
      suppliers,
      customers,
      products,
      branchStocks,
      stockMovements,
      sales: sales.map((raw: any) => saleFromDb(raw, salesByItem[raw.id] || [])),
      stockTransfers: stockTransfers.map((raw: any) => transferFromDb(raw, transfersByItem[raw.id] || [])),
      notifications,
      auditLogs,
      settings: await api.loadSettings(),
      expenses,
      creditSales,
      accountBalances,
      capitals,
      stockRequests: stockRequests.map((raw: any) => requestFromDb(raw, requestsByItem[raw.id] || [])),
      stockAdditions,
      quickSaleButtons,
      cashCredits: cashCreditRows.map((raw: any) => cashCreditFromDb(raw, (repaymentsByCredit[raw.id] || []).map(repaymentFromDb))),
    };
  },

  async loadSettings(): Promise<SystemSettings> {
    try {
      const { data, error } = await supabase.from('system_settings').select('*').eq('id', 'settings-1').maybeSingle();
      if (!error && data) return settingsFromDb(data);
    } catch (e) {
      reportError(e, 'Load settings');
    }
    return seed.defaultSettings;
  },

  // ---------- Writes ----------

  async saveUser(user: User) {
    // CREATE path (new account). The form requires a password + security
    // answer, so the row always carries both hashes and can be safely upserted.
    const passwordHash = user.password ? await sha256Hex(user.password) : undefined;
    const answerHash = user.securityAnswer ? await sha256Hex(user.securityAnswer) : undefined;
    await runOps([{ id: opId(), mode: 'upsert', table: 'users', row: userToDb(user, passwordHash, answerHash) }]);
  },

  /**
   * Profile update on an EXISTING user. Uses a targeted UPDATE so it never
   * inserts a row and never overwrites hashes it was not explicitly given.
   * This avoids the `password_hash NOT NULL` failure that a full-object
   * upsert triggers (the app does not store the hash, so the INSERT candidate
   * would be rejected before ON CONFLICT can run).
   */
  async updateUserProfile(id: string, changes: Partial<User>) {
    const row: Record<string, unknown> = {};
    if (changes.username !== undefined) row.username = changes.username;
    if (changes.email !== undefined) row.email = changes.email || '';
    if (changes.firstName !== undefined) row.first_name = changes.firstName;
    if (changes.lastName !== undefined) row.last_name = changes.lastName;
    if (changes.role !== undefined) row.role = changes.role;
    if (changes.branchId !== undefined) row.branch_id = changes.branchId || null;
    if (changes.isActive !== undefined) row.is_active = changes.isActive;
    if (changes.securityQuestion !== undefined) row.security_question = changes.securityQuestion || null;
    if (changes.password !== undefined) row.password_hash = await sha256Hex(changes.password);
    if (changes.securityAnswer !== undefined) row.security_answer_hash = await sha256Hex(changes.securityAnswer);
    const { error } = await supabase.from('users').update(row).eq('id', id);
    if (error) throw error;
  },
  async saveBranch(branch: Branch) { await runOps([{ id: opId(), mode: 'upsert', table: 'branches', row: branchToDb(branch) }]); },
  async deleteBranch(id: string) {
    await runOps([
      { id: opId(), mode: 'delete', table: 'account_balances', column: 'branch_id', value: id },
      { id: opId(), mode: 'delete', table: 'capitals', column: 'branch_id', value: id },
      { id: opId(), mode: 'delete', table: 'branches', column: 'id', value: id },
    ]);
  },
  async saveCategory(category: Category) { await runOps([{ id: opId(), mode: 'upsert', table: 'categories', row: categoryToDb(category) }]); },
  async saveSupplier(supplier: Supplier) { await runOps([{ id: opId(), mode: 'upsert', table: 'suppliers', row: supplierToDb(supplier) }]); },
  async saveCustomer(customer: Customer) { await runOps([{ id: opId(), mode: 'upsert', table: 'customers', row: customerToDb(customer) }]); },

  async deleteCategory(id: string) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw error;
  },
  async deleteSupplier(id: string) {
    const { error } = await supabase.from('suppliers').delete().eq('id', id);
    if (error) throw error;
  },
  async deleteCustomer(id: string) {
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
  },
  async saveProduct(product: Product) { await runOps([{ id: opId(), mode: 'upsert', table: 'products', row: productToDb(product) }]); },

  /** Permanently removes a product and all of its related rows from the DB. */
  async deleteProduct(id: string) {
    await runOps([
      { id: opId(), mode: 'delete', table: 'sale_items', column: 'product_id', value: id },
      { id: opId(), mode: 'delete', table: 'stock_request_items', column: 'product_id', value: id },
      { id: opId(), mode: 'delete', table: 'transfer_items', column: 'product_id', value: id },
      { id: opId(), mode: 'delete', table: 'stock_movements', column: 'product_id', value: id },
      { id: opId(), mode: 'delete', table: 'branch_stock', column: 'product_id', value: id },
      { id: opId(), mode: 'delete', table: 'products', column: 'id', value: id },
    ]);
  },
  async saveBranchStock(stock: BranchStock) { await runOps([{ id: opId(), mode: 'upsert', table: 'branch_stock', row: stockToDb(stock) }]); },
  async saveStockMovement(movement: StockMovement) { await runOps([{ id: opId(), mode: 'upsert', table: 'stock_movements', row: movementToDb(movement) }]); },

  async saveTransfer(transfer: StockTransfer) {
    await runOps([
      { id: opId(), mode: 'upsert', table: 'stock_transfers', row: transferToDb(transfer) },
      { id: opId(), mode: 'delete', table: 'transfer_items', column: 'transfer_id', value: transfer.id },
      ...transfer.items.map((i) => ({
        id: opId(),
        mode: 'upsert' as const,
        table: 'transfer_items',
        row: { id: `${transfer.id}-${i.productId}`, transfer_id: transfer.id, product_id: i.productId, quantity: i.quantity, received_quantity: i.receivedQuantity ?? null },
      })),
    ]);
  },

  async saveSale(sale: Sale) {
    await runOps([
      { id: opId(), mode: 'upsert', table: 'sales', row: saleToDb(sale) },
      { id: opId(), mode: 'delete', table: 'sale_items', column: 'sale_id', value: sale.id },
      ...sale.items.map((i) => ({ id: opId(), mode: 'upsert' as const, table: 'sale_items', row: saleItemToDb(sale.id, i) })),
    ]);
  },

  async saveSaleReturn(returnSale: SaleReturn) { await runOps([{ id: opId(), mode: 'upsert', table: 'sale_returns', row: returnToDb(returnSale) }]); },
  async saveNotification(notification: Notification) { await runOps([{ id: opId(), mode: 'upsert', table: 'notifications', row: notificationToDb(notification) }]); },
  async saveAuditLog(log: AuditLog) { await runOps([{ id: opId(), mode: 'upsert', table: 'audit_logs', row: auditToDb(log) }]); },
  async saveSettings(settings: SystemSettings) { await runOps([{ id: opId(), mode: 'upsert', table: 'system_settings', row: settingsToDb(settings) }]); },
  async saveExpense(expense: Expense) { await runOps([{ id: opId(), mode: 'upsert', table: 'expenses', row: expenseToDb(expense) }]); },

  async deleteExpense(id: string) {
    await runOps([{ id: opId(), mode: 'delete', table: 'expenses', column: 'id', value: id }]);
  },

  async saveCreditSale(creditSale: CreditSale) { await runOps([{ id: opId(), mode: 'upsert', table: 'credit_sales', row: creditToDb(creditSale) }]); },
  async saveAccountBalance(balance: AccountBalance) { await runOps([{ id: opId(), mode: 'upsert', table: 'account_balances', row: balanceToDb(balance) }]); },
  async saveCapital(capital: Capital) { await runOps([{ id: opId(), mode: 'upsert', table: 'capitals', row: capitalToDb(capital) }]); },

  async saveStockRequest(request: StockRequest) {
    await runOps([
      { id: opId(), mode: 'upsert', table: 'stock_requests', row: requestToDb(request) },
      { id: opId(), mode: 'delete', table: 'stock_request_items', column: 'request_id', value: request.id },
      ...request.items.map((i) => ({ id: opId(), mode: 'upsert' as const, table: 'stock_request_items', row: requestItemToDb(request.id, i) })),
    ]);
  },

  async saveStockAddition(addition: StockAddition) { await runOps([{ id: opId(), mode: 'upsert', table: 'stock_additions', row: additionToDb(addition) }]); },

  async saveCashCredit(credit: CashCredit) {
    await runOps([
      { id: opId(), mode: 'upsert', table: 'cash_credits', row: cashCreditToDb(credit) },
      { id: opId(), mode: 'delete', table: 'cash_credit_repayments', column: 'cash_credit_id', value: credit.id },
      ...credit.repayments.map((r) => ({
        id: opId(),
        mode: 'upsert' as const,
        table: 'cash_credit_repayments',
        row: repaymentToDb(credit.id, r),
      })),
    ]);
  },

  async deleteCashCredit(id: string) {
    await runOps([
      { id: opId(), mode: 'delete', table: 'cash_credit_repayments', column: 'cash_credit_id', value: id },
      { id: opId(), mode: 'delete', table: 'cash_credits', column: 'id', value: id },
    ]);
  },

  /** Returns the security question for a user (username or email), for the reset flow. */
  async getSecurityQuestion(usernameOrEmail: string): Promise<string> {
    guardConfigured();
    const value = usernameOrEmail.trim().toLowerCase();
    let data: any = null;
    const byUsername = await supabase.from('users').select('*').ilike('username', value).maybeSingle();
    if (byUsername.error) throw byUsername.error;
    if (byUsername.data) data = byUsername.data;
    if (!data) {
      const byEmail = await supabase.from('users').select('*').ilike('email', value).maybeSingle();
      if (byEmail.error) throw byEmail.error;
      data = byEmail.data;
    }
    if (!data) throw new Error('No account found with that username or email.');
    if (!data.is_active) throw new Error('This account is deactivated. Please contact your administrator.');
    if (!data.security_question) throw new Error('This account has no security question set. Please contact your administrator.');
    return String(data.security_question);
  },

  /**
   * Verifies the security answer and sets a new password for the user.
   * Returns false when the answer is wrong (throws for other failures).
   */
  async resetPassword(usernameOrEmail: string, answer: string, newPassword: string): Promise<boolean> {
    guardConfigured();
    const value = usernameOrEmail.trim().toLowerCase();
    let data: any = null;
    const byUsername = await supabase.from('users').select('*').ilike('username', value).maybeSingle();
    if (byUsername.error) throw byUsername.error;
    if (byUsername.data) data = byUsername.data;
    if (!data) {
      const byEmail = await supabase.from('users').select('*').ilike('email', value).maybeSingle();
      if (byEmail.error) throw byEmail.error;
      data = byEmail.data;
    }
    if (!data) throw new Error('No account found with that username or email.');
    if (!data.is_active) throw new Error('This account is deactivated. Please contact your administrator.');
    if (!data.security_answer_hash) throw new Error('This account has no security answer set. Please contact your administrator.');

    const answerHash = await sha256Hex(answer.trim());
    if (answerHash !== data.security_answer_hash) {
      return false;
    }

    const passwordHash = await sha256Hex(newPassword);
    const { error } = await supabase.from('users').update({ password_hash: passwordHash }).eq('id', data.id);
    if (error) throw error;
    return true;
  },

  /**
   * Verifies the current password for a logged-in user and updates it.
   * Returns false when the current password is wrong (throws for other failures).
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
    guardConfigured();
    const { data, error } = await supabase.from('users').select('password_hash').eq('id', userId).maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('User account not found.');

    const currentHash = await sha256Hex(currentPassword);
    if (currentHash !== data.password_hash) {
      return false;
    }

    const passwordHash = await sha256Hex(newPassword);
    const { error: updateError } = await supabase.from('users').update({ password_hash: passwordHash }).eq('id', userId);
    if (updateError) throw updateError;
    return true;
  },

  async saveQuickSaleButton(button: QuickSaleButton) { await runOps([{ id: opId(), mode: 'upsert', table: 'quick_sale_buttons', row: quickButtonToDb(button) }]); },

  async deleteQuickSaleButton(id: string) {
    await runOps([{ id: opId(), mode: 'delete', table: 'quick_sale_buttons', column: 'id', value: id }]);
  },
};