import type {
  Branch,
  BranchStock,
  Category,
  CreditSale,
  Customer,
  Expense,
  Product,
  Sale,
  StockRequest,
  Supplier,
  User,
} from '../types';

declare global {
  interface ImportMeta {
    env: Record<string, string | undefined>;
  }
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

type ApiList<T> = { results?: T[] } | T[];

const getToken = () => localStorage.getItem('jj-fresh-access-token');
const setTokens = (access: string, refresh: string) => {
  localStorage.setItem('jj-fresh-access-token', access);
  localStorage.setItem('jj-fresh-refresh-token', refresh);
};

export const clearApiTokens = () => {
  localStorage.removeItem('jj-fresh-access-token');
  localStorage.removeItem('jj-fresh-refresh-token');
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `API request failed: ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

async function list<T>(path: string): Promise<T[]> {
  const data = await request<ApiList<T>>(path);
  return Array.isArray(data) ? data : data.results || [];
}

const userFromApi = (u: any): User => ({
  id: String(u.id),
  username: u.username,
  email: u.email || '',
  password: '',
  firstName: u.first_name || '',
  lastName: u.last_name || '',
  role: u.role,
  branchId: u.branch ? String(u.branch) : null,
  isActive: u.is_active,
  createdAt: u.date_joined || new Date().toISOString(),
});

const branchFromApi = (b: any): Branch => ({
  id: String(b.id), name: b.name, address: b.address || '', phone: b.phone || '', email: b.email || '',
  manager: '', isActive: b.is_active, createdAt: b.created_at,
});

const categoryFromApi = (c: any): Category => ({ id: String(c.id), name: c.name, description: c.description || '', isActive: c.is_active });

const supplierFromApi = (s: any): Supplier => ({
  id: String(s.id), name: s.name, contactPerson: s.contact_person || '', phone: s.phone || '', email: s.email || '',
  address: s.address || '', isActive: s.is_active, createdAt: s.created_at,
});

const customerFromApi = (c: any): Customer => ({
  id: String(c.id), name: c.name, phone: c.phone || '', email: c.email || '', address: c.address || '',
  creditBalance: Number(c.credit_balance || 0), totalPurchases: Number(c.total_purchases || 0),
  createdAt: c.created_at, isActive: c.is_active,
});

const productFromApi = (p: any): Product => ({
  id: String(p.id), name: p.name, sku: p.sku, barcode: p.barcode || '', categoryId: String(p.category),
  supplierId: p.supplier ? String(p.supplier) : '', description: p.description || '', buyingPrice: Number(p.buying_price),
  sellingPrice: Number(p.selling_price), vatPercent: Number(p.vat_percent || 0), minimumStock: Number(p.minimum_stock || 0),
  expiryDate: p.expiry_date || undefined, imageUrl: p.image || undefined, isActive: p.is_active, createdAt: p.created_at,
});

const stockFromApi = (s: any): BranchStock => ({
  id: String(s.id), productId: String(s.product), branchId: String(s.branch), quantity: Number(s.quantity), lastUpdated: s.last_updated,
});

const saleFromApi = (s: any): Sale => ({
  id: String(s.id), invoiceNumber: s.invoice_number, branchId: String(s.branch), customerId: s.customer ? String(s.customer) : undefined,
  userId: String(s.cashier), items: (s.items || []).map((i: any) => ({
    id: String(i.id), productId: String(i.product), quantity: Number(i.quantity), unitPrice: Number(i.unit_price),
    discount: Number(i.discount || 0), vatAmount: Number(i.vat_amount || 0), total: Number(i.total),
  })), subtotal: Number(s.subtotal), totalDiscount: Number(s.total_discount || 0), totalVat: Number(s.total_vat || 0),
  totalAmount: Number(s.total_amount), amountPaid: Number(s.amount_paid), balance: Number(s.balance || 0),
  paymentMethod: s.payment_method, profit: Number(s.profit || 0), createdAt: s.created_at, isReturned: s.is_returned,
});

const creditFromApi = (c: any): CreditSale => ({
  id: String(c.id), saleId: String(c.sale), customerId: String(c.customer), branchId: String(c.branch),
  totalAmount: Number(c.total_amount), amountPaid: Number(c.amount_paid), balance: Number(c.balance),
  dueDate: c.due_date || undefined, status: c.status, createdAt: c.created_at, updatedAt: c.updated_at,
});

const expenseFromApi = (e: any): Expense => ({
  id: String(e.id), branchId: String(e.branch), category: e.category, description: e.description,
  amount: Number(e.amount), date: e.date, recordedBy: e.recorded_by ? String(e.recorded_by) : '', createdAt: e.created_at,
});

const stockRequestFromApi = (r: any): StockRequest => ({
  id: String(r.id), requestNumber: r.request_number, branchId: String(r.branch), requestedBy: String(r.requested_by),
  items: (r.items || []).map((i: any) => ({ productId: String(i.product), requestedQuantity: Number(i.requested_quantity), approvedQuantity: i.approved_quantity ? Number(i.approved_quantity) : undefined, unitCost: Number(i.unit_cost), totalCost: Number(i.total_cost) })),
  totalCost: Number(r.total_cost || 0), status: r.status, notes: r.notes || '', approvedBy: r.approved_by ? String(r.approved_by) : undefined,
  approvedAt: r.approved_at || undefined, rejectionReason: r.rejection_reason || undefined, createdAt: r.created_at, updatedAt: r.updated_at,
});

export const api = {
  async login(username: string, password: string) {
    const token = await request<{ access: string; refresh: string }>('/auth/token/', {
      method: 'POST', body: JSON.stringify({ username, password }),
    });
    setTokens(token.access, token.refresh);
    return api.me();
  },
  async me() { return userFromApi(await request('/me/')); },
  async loadAll() {
    const [branches, categories, suppliers, customers, products, branchStocks, sales, creditSales, expenses, stockRequests] = await Promise.all([
      list<any>('/branches/').then((x) => x.map(branchFromApi)),
      list<any>('/categories/').then((x) => x.map(categoryFromApi)),
      list<any>('/suppliers/').then((x) => x.map(supplierFromApi)),
      list<any>('/customers/').then((x) => x.map(customerFromApi)),
      list<any>('/products/').then((x) => x.map(productFromApi)),
      list<any>('/branch-stock/').then((x) => x.map(stockFromApi)),
      list<any>('/sales/').then((x) => x.map(saleFromApi)),
      list<any>('/credit-sales/').then((x) => x.map(creditFromApi)),
      list<any>('/expenses/').then((x) => x.map(expenseFromApi)),
      list<any>('/stock-requests/').then((x) => x.map(stockRequestFromApi)),
    ]);
    return { branches, categories, suppliers, customers, products, branchStocks, sales, creditSales, expenses, stockRequests };
  },
  async createSale(sale: Sale) {
    return saleFromApi(await request('/sales/', { method: 'POST', body: JSON.stringify({
      invoice_number: sale.invoiceNumber, branch: Number(sale.branchId), customer: sale.customerId ? Number(sale.customerId) : null,
      subtotal: sale.subtotal, total_discount: sale.totalDiscount, total_vat: sale.totalVat, total_amount: sale.totalAmount,
      amount_paid: sale.amountPaid, balance: sale.balance, payment_method: sale.paymentMethod,
      items: sale.items.map((i) => ({ product: Number(i.productId), quantity: i.quantity, unit_price: i.unitPrice, discount: i.discount, vat_amount: i.vatAmount, total: i.total })),
    }) }));
  },
  async createExpense(expense: Expense) {
    return expenseFromApi(await request('/expenses/', { method: 'POST', body: JSON.stringify({ branch: Number(expense.branchId), category: expense.category, description: expense.description, amount: expense.amount, date: expense.date }) }));
  },
  async payCreditSale(id: string, amount: number) {
    return creditFromApi(await request(`/credit-sales/${id}/pay/`, { method: 'POST', body: JSON.stringify({ amount }) }));
  },
};