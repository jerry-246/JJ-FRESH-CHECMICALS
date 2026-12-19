import { create } from 'zustand';
import {
  User,
  Branch,
  Category,
  Supplier,
  Customer,
  Product,
  BranchStock,
  StockMovement,
  Sale,
  StockTransfer,
  Notification,
  AuditLog,
  SystemSettings,
  Expense,
  CreditSale,
  AccountBalance,
  Capital,
  StockRequest,
  StockAddition,
  QuickSaleButton,
  CashCredit,
  CashCreditRepayment,
} from '../types';
import { api, clearApiTokens } from '../services/api';
import { reportError, notifySuccess } from '../utils/errorBus';

const DEFAULT_SETTINGS: SystemSettings = {
  businessName: 'JJ Fresh Chemicals',
  businessAddress: '',
  businessPhone: '',
  businessEmail: '',
  logoUrl: '',
  taxRate: 0,
  currency: 'UGX',
  lowStockThreshold: 10,
  receiptFooter: '',
};

function generateInvoiceNumber(branchId: string): string {
  const prefix = branchId === 'branch-1' ? 'MAS' : 'IGA';
  const timestamp = Date.now().toString().slice(-5);
  return `INV-${prefix}-${timestamp}`;
}

const AUTH_STORAGE_KEY = 'jj-pos-auth';

// A session marker is the ONLY thing kept in browser storage. No user data,
// branch or otherwise, is stored here - the authoritative record is always
// re-read from the database on every boot/login/sync.
function loadStoredAuth(): { userId: string | null; isAuthenticated: boolean } {
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(AUTH_STORAGE_KEY) : null;
    if (!raw) return { userId: null, isAuthenticated: false };
    const parsed = JSON.parse(raw);
    return {
      userId: parsed && (parsed.userId || parsed.currentUser?.id) || null,
      isAuthenticated: !!(parsed && parsed.isAuthenticated),
    };
  } catch {
    return { userId: null, isAuthenticated: false };
  }
}

function persistSession(userId: string | null, isAuthenticated: boolean) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (!isAuthenticated || !userId) {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ userId, isAuthenticated: true }));
    }
  } catch {
    // Non-fatal; session simply won't survive a refresh.
  }
}

const storedAuth = loadStoredAuth();

interface POSState {
  // Auth
  currentUser: User | null;
  isAuthenticated: boolean;
  /** True while Supabase data is being fetched after a restored session/reload. */
  isBootSyncing: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  /** Reloads every entity from Supabase into the store. */
  refreshData: () => Promise<void>;
  /** Full strict reload used by live auto-sync; throws (keeps last good data) on any failure. */
  syncNow: () => Promise<void>;

  // Data
  users: User[];
  branches: Branch[];
  categories: Category[];
  suppliers: Supplier[];
  customers: Customer[];
  products: Product[];
  branchStocks: BranchStock[];
  stockMovements: StockMovement[];
  sales: Sale[];
  stockTransfers: StockTransfer[];
  notifications: Notification[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  expenses: Expense[];
  creditSales: CreditSale[];
  accountBalances: AccountBalance[];
  capitals: Capital[];
  stockRequests: StockRequest[];
  stockAdditions: StockAddition[];
  quickSaleButtons: QuickSaleButton[];
  cashCredits: CashCredit[];

  // User Management
  addUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deactivateUser: (id: string) => void;

  // Branch Management
  addBranch: (branch: Branch) => void;
  updateBranch: (id: string, updates: Partial<Branch>) => void;
  deactivateBranch: (id: string) => void;
  activateBranch: (id: string) => void;
  deleteBranch: (id: string) => void;

  // Category Management
  addCategory: (category: Category) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;
  activateCategory: (id: string) => void;
  deactivateCategory: (id: string) => void;
  deleteCategory: (id: string) => void;

  // Supplier Management
  addSupplier: (supplier: Supplier) => void;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  activateSupplier: (id: string) => void;
  deactivateSupplier: (id: string) => void;
  deleteSupplier: (id: string) => void;

  // Customer Management
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  activateCustomer: (id: string) => void;
  deactivateCustomer: (id: string) => void;
  deleteCustomer: (id: string) => void;

  // Product Management
  addProduct: (product: Product, initialStock?: { branchId: string; quantity: number }) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deactivateProduct: (id: string) => void;
  activateProduct: (id: string) => void;
  deleteProduct: (id: string) => void;

  // Stock Management
  updateBranchStock: (productId: string, branchId: string, quantity: number, type: StockMovement['movementType'], reason: string) => void;
  addStockMovement: (movement: StockMovement) => void;
  saveBranchPrices: (productId: string, prices: Record<string, { sellingPrice?: number; buyingPrice?: number }>) => void;

  // Transfer Management
  createTransfer: (transfer: StockTransfer) => void;
  completeTransfer: (id: string, receivedQuantities: Record<string, number>) => void;
  cancelTransfer: (id: string) => void;

  // Sale Management
  createSale: (sale: Sale) => void;
  deleteSale: (saleId: string) => void;
  returnSale: (saleId: string, reason: string, items: { productId: string; quantity: number; unitPrice: number }[]) => void;

  // Notification Management
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notification: Notification) => void;

  // Audit Log
  addAuditLog: (log: AuditLog) => void;

  // Settings
  updateSettings: (settings: Partial<SystemSettings>) => void;

  // Expense Management
  addExpense: (expense: Expense) => void;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;

  // Credit Sale Management
  addCreditSale: (creditSale: CreditSale) => void;
  updateCreditSalePayment: (id: string, amountPaid: number) => void;

  // Account Balance Management
  updateAccountBalance: (branchId: string, updates: Partial<AccountBalance>) => void;

  // Capital Management
  updateCapital: (branchId: string, updates: Partial<Capital>) => void;

  // Stock Request Management
  createStockRequest: (request: StockRequest) => void;
  approveStockRequest: (id: string, approvedBy: string) => void;
  rejectStockRequest: (id: string, rejectedBy: string, reason: string) => void;
  completeStockRequest: (id: string, additions: StockAddition) => void;
  addStockAddition: (addition: StockAddition) => void;
  deleteStockRequest: (id: string) => void;

  // Cash Credits (cash out of the till)
  addCashCredit: (credit: CashCredit) => void;
  updateCashCredit: (id: string, updates: Partial<CashCredit>) => void;
  deleteCashCredit: (id: string) => void;
  repayCashCredit: (id: string, repayment: CashCreditRepayment) => void;
  /** Net cash removed from the till for a branch (outstanding balances) */
  getCashCreditOutstanding: (branchId?: string) => number;

  // Quick Sale Buttons
  addQuickSaleButton: (button: QuickSaleButton) => void;
  updateQuickSaleButton: (id: string, updates: Partial<QuickSaleButton>) => void;
  deleteQuickSaleButton: (id: string) => void;
  /**
   * Executes a quick sale button in the background:
   * validates stock, creates the sale (which deducts stock and writes to
   * sales history), logs the audit trail, and returns the result.
   */
  executeQuickSale: (button: QuickSaleButton, branchId: string, userId: string) => { ok: boolean; message: string; sale?: Sale };

  // Helpers
  getBranchStock: (productId: string, branchId: string) => BranchStock | undefined;
  getBranchStocks: (branchId: string) => BranchStock[];
  getProductById: (id: string) => Product | undefined;
  getBranchById: (id: string) => Branch | undefined;
  getUserById: (id: string) => User | undefined;
  getCategoryById: (id: string) => Category | undefined;
  getSupplierById: (id: string) => Supplier | undefined;
  getCustomerById: (id: string) => Customer | undefined;
  getUnreadNotificationCount: () => number;
}

export const useStore = create<POSState>()((set, get) => ({
  // Initial Auth State (currentUser is intentionally null: identity is only
  // ever established from DB rows once the boot sync resolves).
  currentUser: null,
  isAuthenticated: storedAuth.isAuthenticated,
  isBootSyncing: storedAuth.isAuthenticated,

  // Initial Data
  users: [],
  branches: [],
  categories: [],
  suppliers: [],
  customers: [],
  products: [],
  branchStocks: [],
  stockMovements: [],
  sales: [],
  stockTransfers: [],
  notifications: [],
  auditLogs: [],
  settings: DEFAULT_SETTINGS,
  expenses: [],
  creditSales: [],
  accountBalances: [],
  capitals: [],
  stockRequests: [],
  stockAdditions: [],
  quickSaleButtons: [],
  cashCredits: [],

  // Auth Actions
  login: async (username: string, password: string) => {
    const user = await api.login(username, password);
    persistSession(user.id, true);
    set({ currentUser: user, isAuthenticated: true, isBootSyncing: true });
    void get().refreshData().catch(() => {
      // Sync failures are reported by refreshData itself; login still succeeds.
    });

    get().addAuditLog({
      id: `log-${Date.now()}`,
      action: 'login',
      module: 'auth',
      description: `${user.firstName} ${user.lastName} logged in via backend`,
      userId: user.id,
      branchId: user.branchId || undefined,
      createdAt: new Date().toISOString(),
    });
    return true;
  },

  refreshData: async () => {
    try {
      const loaded = await api.loadAll();
      set({ ...(loaded as Record<string, unknown>), isBootSyncing: false });
      // If this is a restored session, resolve identity from the fresh DB rows
      // (a session marker is all storage carries - never a user snapshot).
      const session = loadStoredAuth();
      if (session.isAuthenticated && session.userId && !get().currentUser) {
        const fresh = (loaded as { users?: User[] }).users?.find((u) => u.id === session.userId);
        if (fresh && fresh.isActive) {
          set({ currentUser: fresh, isAuthenticated: true });
          persistSession(fresh.id, true);
        } else {
          // Account disappeared or is deactivated in the DB - drop the session.
          clearApiTokens();
          persistSession(null, false);
          set({ currentUser: null, isAuthenticated: false });
        }
      }
      const loadedProducts = (loaded as { products?: Product[] }).products;
      if (loadedProducts && loadedProducts.length > 0) {
        const repaired = await api.backfillProductImages(loadedProducts).catch(() => []);
        if (repaired.length > 0) set({ products: repaired });
      }
    } catch (e) {
      set({ isBootSyncing: false });
      // A restored session whose sync failed has no DB identity to render the
      // app safely, so fall back to the login screen (nothing cached to show).
      const session = loadStoredAuth();
      if (session.isAuthenticated && session.userId && !get().currentUser) {
        persistSession(null, false);
        set({ currentUser: null, isAuthenticated: false });
      }
      reportError(e, 'Refresh data');
    }
  },

  syncNow: async () => {
    const loaded = await api.loadAll(true);
    set({ ...(loaded as Record<string, unknown>), isBootSyncing: false });
  },

  logout: () => {
    const { currentUser, addAuditLog } = get();
    if (currentUser) {
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'logout',
        module: 'auth',
        description: `${currentUser.firstName} ${currentUser.lastName} logged out`,
        userId: currentUser.id,
        branchId: currentUser.branchId || undefined,
        createdAt: new Date().toISOString(),
      });
    }
    clearApiTokens();
    persistSession(null, false);
    set({ currentUser: null, isAuthenticated: false });
  },

  // User Management
  addUser: (user) => {
    set((state) => ({
      users: [...state.users, user],
    }));
    notifySuccess(`${user.firstName} ${user.lastName} added as ${user.role === 'admin' ? 'admin' : 'sales rep'}.`, 'Users');
    void api.saveUser(user).catch((err) => {
      reportError(err, 'Save user');
      if (get().users.some((u) => u.id === user.id)) {
        set((state) => ({ users: state.users.filter((u) => u.id !== user.id) }));
      }
    });
  },

  updateUser: (id, updates) => {
    const user = get().users.find((u) => u.id === id);
    if (!user) return;
    const updated = { ...user, ...updates };
    const revertPatch: Partial<User> = {};
    (Object.keys(updates) as (keyof User)[]).forEach((k) => {
      (revertPatch as Record<string, unknown>)[k] = (user as unknown as Record<string, unknown>)[k];
    });
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? updated : u)),
      currentUser: id === state.currentUser?.id
        ? { ...state.currentUser, ...updates }
        : state.currentUser,
    }));
    notifySuccess(`${updated.firstName} ${updated.lastName}'s account updated.`, 'Users');
    void api.updateUserProfile(id, updates).catch((err) => {
      reportError(err, 'Save user');
      set((state) => ({
        users: state.users.map((u) => (u.id === id && u === updated ? user : u)),
        currentUser: id === state.currentUser?.id
          ? { ...state.currentUser, ...revertPatch }
          : state.currentUser,
      }));
    });
  },

  deactivateUser: (id) => {
    const user = get().users.find((u) => u.id === id);
    if (!user) return;
    const updated = { ...user, isActive: false };
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? updated : u)),
      currentUser: id === state.currentUser?.id
        ? { ...state.currentUser, isActive: false }
        : state.currentUser,
    }));
    notifySuccess(`${user.firstName} ${user.lastName} deactivated.`, 'Users');
    void api.updateUserProfile(id, { isActive: false }).catch((err) => {
      reportError(err, 'Save user');
      set((state) => ({
        users: state.users.map((u) => (u.id === id && u === updated ? user : u)),
        currentUser: id === state.currentUser?.id
          ? { ...state.currentUser, isActive: true }
          : state.currentUser,
      }));
    });
  },

  // Branch Management
  addBranch: (branch) => {
    const now = new Date().toISOString();
    set((state) => ({
      branches: [...state.branches, branch],
    }));
    // Seed empty balance and capital rows so the new branch works everywhere.
    const balanceId = `bal-${Date.now()}`;
    const newBalance: AccountBalance = { id: balanceId, branchId: branch.id, openingBalance: 0, totalSales: 0, totalExpenses: 0, totalReceived: 0, currentBalance: 0, lastUpdated: now };
    const capitalId = `cap-${Date.now()}`;
    const newCapital: Capital = { id: capitalId, branchId: branch.id, initialCapital: 0, additionalCapital: 0, totalCapital: 0, stockValue: 0, cashInHand: 0, lastUpdated: now };
    set((state) => ({
      accountBalances: [...state.accountBalances, newBalance],
      capitals: [...state.capitals, newCapital],
    }));
    notifySuccess(`Branch "${branch.name}" created.`, 'Branches');
    void api.saveBranch(branch).catch((err) => {
      reportError(err, 'Save branch');
      if (get().branches.some((b) => b.id === branch.id)) {
        set((state) => ({ branches: state.branches.filter((b) => b.id !== branch.id) }));
      }
    });
    void api.saveAccountBalance(newBalance).catch((err) => reportError(err, 'Save balance'));
    void api.saveCapital(newCapital).catch((err) => reportError(err, 'Save capital'));
  },

  updateBranch: (id, updates) => {
    const branch = get().branches.find((b) => b.id === id);
    if (!branch) return;
    const updated = { ...branch, ...updates };
    set((state) => ({
      branches: state.branches.map((b) => (b.id === id ? updated : b)),
    }));
    notifySuccess(`Branch "${updated.name}" updated.`, 'Branches');
    void api.saveBranch(updated).catch((err) => {
      reportError(err, 'Save branch');
      set((state) => ({
        branches: state.branches.map((b) => (b.id === id && b === updated ? branch : b)),
      }));
    });
  },

  deactivateBranch: (id) => {
    const branch = get().branches.find((b) => b.id === id);
    if (!branch) return;
    const updated = { ...branch, isActive: false };
    set((state) => ({
      branches: state.branches.map((b) => (b.id === id ? updated : b)),
    }));
    notifySuccess(`Branch "${branch.name}" deactivated.`, 'Branches');
    void api.saveBranch(updated).catch((err) => {
      reportError(err, 'Save branch');
      set((state) => ({
        branches: state.branches.map((b) => (b.id === id && b === updated ? branch : b)),
      }));
    });
  },

  activateBranch: (id) => {
    const branch = get().branches.find((b) => b.id === id);
    if (!branch) return;
    const updated = { ...branch, isActive: true };
    set((state) => ({
      branches: state.branches.map((b) => (b.id === id ? updated : b)),
    }));
    notifySuccess(`Branch "${branch.name}" activated.`, 'Branches');
    void api.saveBranch(updated).catch((err) => {
      reportError(err, 'Save branch');
      set((state) => ({
        branches: state.branches.map((b) => (b.id === id && b === updated ? branch : b)),
      }));
    });
  },

  deleteBranch: (id) => {
    const branch = get().branches.find((b) => b.id === id);
    set((state) => ({
      branches: state.branches.filter((b) => b.id !== id),
    }));
    notifySuccess(`Branch "${branch?.name || ''}" deleted.`, 'Branches');
    void api.deleteBranch(id).catch((err) => {
      reportError(err, 'Delete branch');
      if (branch && !get().branches.some((b) => b.id === id)) {
        set((state) => ({ branches: [...state.branches, branch] }));
      }
    });
  },

  // Category Management
  addCategory: (category) => {
    set((state) => ({
      categories: [...state.categories, category],
    }));
    notifySuccess(`Category "${category.name}" added.`, 'Categories');
    void api.saveCategory(category).catch((err) => {
      reportError(err, 'Save category');
      if (get().categories.some((c) => c.id === category.id)) {
        set((state) => ({ categories: state.categories.filter((c) => c.id !== category.id) }));
      }
    });
  },

  updateCategory: (id, updates) => {
    const category = get().categories.find((c) => c.id === id);
    if (!category) return;
    const updated = { ...category, ...updates };
    set((state) => ({
      categories: state.categories.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Category "${updated.name}" updated.`, 'Categories');
    void api.saveCategory(updated).catch((err) => {
      reportError(err, 'Save category');
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id && c === updated ? category : c)),
      }));
    });
  },

  activateCategory: (id) => {
    const category = get().categories.find((c) => c.id === id);
    if (!category) return;
    const updated = { ...category, isActive: true };
    set((state) => ({
      categories: state.categories.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Category "${updated.name}" activated.`, 'Categories');
    void api.saveCategory(updated).catch((err) => {
      reportError(err, 'Save category');
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id && c === updated ? category : c)),
      }));
    });
  },

  deactivateCategory: (id) => {
    const category = get().categories.find((c) => c.id === id);
    if (!category) return;
    const updated = { ...category, isActive: false };
    set((state) => ({
      categories: state.categories.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Category "${updated.name}" deactivated. Its products are kept, but the category is hidden.`, 'Categories');
    void api.saveCategory(updated).catch((err) => {
      reportError(err, 'Save category');
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id && c === updated ? category : c)),
      }));
    });
  },

  deleteCategory: (id) => {
    const category = get().categories.find((c) => c.id === id);
    if (!category) return;
    set((state) => ({ categories: state.categories.filter((c) => c.id !== id) }));
    notifySuccess(`Category "${category.name}" deleted.`, 'Categories');
    void api.deleteCategory(id).catch((err) => {
      reportError(err, 'Delete category');
      set((state) => ({
        categories: state.categories.some((c) => c.id === id)
          ? state.categories
          : [...state.categories, category],
      }));
    });
  },

  // Supplier Management
  addSupplier: (supplier) => {
    set((state) => ({
      suppliers: [...state.suppliers, supplier],
    }));
    notifySuccess(`Supplier "${supplier.name}" added.`, 'Suppliers');
    void api.saveSupplier(supplier).catch((err) => {
      reportError(err, 'Save supplier');
      if (get().suppliers.some((s) => s.id === supplier.id)) {
        set((state) => ({ suppliers: state.suppliers.filter((s) => s.id !== supplier.id) }));
      }
    });
  },

  updateSupplier: (id, updates) => {
    const supplier = get().suppliers.find((s) => s.id === id);
    if (!supplier) return;
    const updated = { ...supplier, ...updates };
    set((state) => ({
      suppliers: state.suppliers.map((s) => (s.id === id ? updated : s)),
    }));
    notifySuccess(`Supplier "${updated.name}" updated.`, 'Suppliers');
    void api.saveSupplier(updated).catch((err) => {
      reportError(err, 'Save supplier');
      set((state) => ({
        suppliers: state.suppliers.map((s) => (s.id === id && s === updated ? supplier : s)),
      }));
    });
  },

  activateSupplier: (id) => {
    const supplier = get().suppliers.find((s) => s.id === id);
    if (!supplier) return;
    const updated = { ...supplier, isActive: true };
    set((state) => ({
      suppliers: state.suppliers.map((s) => (s.id === id ? updated : s)),
    }));
    notifySuccess(`Supplier "${updated.name}" activated.`, 'Suppliers');
    void api.saveSupplier(updated).catch((err) => {
      reportError(err, 'Save supplier');
      set((state) => ({
        suppliers: state.suppliers.map((s) => (s.id === id && s === updated ? supplier : s)),
      }));
    });
  },

  deactivateSupplier: (id) => {
    const supplier = get().suppliers.find((s) => s.id === id);
    if (!supplier) return;
    const updated = { ...supplier, isActive: false };
    set((state) => ({
      suppliers: state.suppliers.map((s) => (s.id === id ? updated : s)),
    }));
    notifySuccess(`Supplier "${updated.name}" deactivated. Existing products stay linked to it.`, 'Suppliers');
    void api.saveSupplier(updated).catch((err) => {
      reportError(err, 'Save supplier');
      set((state) => ({
        suppliers: state.suppliers.map((s) => (s.id === id && s === updated ? supplier : s)),
      }));
    });
  },

  deleteSupplier: (id) => {
    const supplier = get().suppliers.find((s) => s.id === id);
    if (!supplier) return;
    set((state) => ({ suppliers: state.suppliers.filter((s) => s.id !== id) }));
    notifySuccess(`Supplier "${supplier.name}" deleted.`, 'Suppliers');
    void api.deleteSupplier(id).catch((err) => {
      reportError(err, 'Delete supplier');
      set((state) => ({
        suppliers: state.suppliers.some((s) => s.id === id)
          ? state.suppliers
          : [...state.suppliers, supplier],
      }));
    });
  },

  // Customer Management
  addCustomer: (customer) => {
    set((state) => ({
      customers: [...state.customers, customer],
    }));
    notifySuccess(`Customer "${customer.name}" added.`, 'Customers');
    void api.saveCustomer(customer).catch((err) => {
      reportError(err, 'Save customer');
      if (get().customers.some((c) => c.id === customer.id)) {
        set((state) => ({ customers: state.customers.filter((c) => c.id !== customer.id) }));
      }
    });
  },

  updateCustomer: (id, updates) => {
    const customer = get().customers.find((c) => c.id === id);
    if (!customer) return;
    const updated = { ...customer, ...updates };
    set((state) => ({
      customers: state.customers.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Customer "${updated.name}" updated.`, 'Customers');
    void api.saveCustomer(updated).catch((err) => {
      reportError(err, 'Save customer');
      set((state) => ({
        customers: state.customers.map((c) => (c.id === id && c === updated ? customer : c)),
      }));
    });
  },

  activateCustomer: (id) => {
    const customer = get().customers.find((c) => c.id === id);
    if (!customer) return;
    const updated = { ...customer, isActive: true };
    set((state) => ({
      customers: state.customers.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Customer "${updated.name}" activated.`, 'Customers');
    void api.saveCustomer(updated).catch((err) => {
      reportError(err, 'Save customer');
      set((state) => ({
        customers: state.customers.map((c) => (c.id === id && c === updated ? customer : c)),
      }));
    });
  },

  deactivateCustomer: (id) => {
    const customer = get().customers.find((c) => c.id === id);
    if (!customer) return;
    const updated = { ...customer, isActive: false };
    set((state) => ({
      customers: state.customers.map((c) => (c.id === id ? updated : c)),
    }));
    notifySuccess(`Customer "${updated.name}" deactivated. Purchase history is kept.`, 'Customers');
    void api.saveCustomer(updated).catch((err) => {
      reportError(err, 'Save customer');
      set((state) => ({
        customers: state.customers.map((c) => (c.id === id && c === updated ? customer : c)),
      }));
    });
  },

  deleteCustomer: (id) => {
    const customer = get().customers.find((c) => c.id === id);
    if (!customer) return;
    set((state) => ({ customers: state.customers.filter((c) => c.id !== id) }));
    notifySuccess(`Customer "${customer.name}" deleted.`, 'Customers');
    void api.deleteCustomer(id).catch((err) => {
      reportError(err, 'Delete customer');
      set((state) => ({
        customers: state.customers.some((c) => c.id === id)
          ? state.customers
          : [...state.customers, customer],
      }));
    });
  },

  // Product Management
  addProduct: (product, initialStock) => {
    set((state) => ({
      products: [...state.products, product],
    }));
    if (initialStock && initialStock.quantity > 0) {
      // Creates the branch_stock row (and a stock movement) immediately so the
      // new product has usable stock instead of showing 0 units everywhere.
      get().updateBranchStock(
        product.id,
        initialStock.branchId,
        initialStock.quantity,
        'manual_add',
        'Initial stock on product creation'
      );
    }
    notifySuccess(`Product "${product.name}" added.`, 'Products');
    void api.saveProduct(product).catch((err) => {
      reportError(err, 'Save product');
      if (get().products.some((p) => p.id === product.id)) {
        set((state) => ({ products: state.products.filter((p) => p.id !== product.id) }));
      }
    });
  },

  updateProduct: (id, updates) => {
    const product = get().products.find((p) => p.id === id);
    if (!product) return;
    const updated = { ...product, ...updates };
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? updated : p)),
    }));
    notifySuccess(`Product "${updated.name}" updated.`, 'Products');
    void api.saveProduct(updated).catch((err) => {
      reportError(err, 'Save product');
      set((state) => ({
        products: state.products.map((p) => (p.id === id && p === updated ? product : p)),
      }));
    });
  },

  deactivateProduct: (id) => {
    const product = get().products.find((p) => p.id === id);
    if (!product) return;
    const updated = { ...product, isActive: false };
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? updated : p)),
    }));
    notifySuccess(`Product "${product.name}" deactivated.`, 'Products');
    void api.saveProduct(updated).catch((err) => {
      reportError(err, 'Save product');
      set((state) => ({
        products: state.products.map((p) => (p.id === id && p === updated ? product : p)),
      }));
    });
  },

  activateProduct: (id) => {
    const product = get().products.find((p) => p.id === id);
    if (!product) return;
    const updated = { ...product, isActive: true };
    set((state) => ({
      products: state.products.map((p) => (p.id === id ? updated : p)),
    }));
    notifySuccess(`Product "${product.name}" activated.`, 'Products');
    void api.saveProduct(updated).catch((err) => {
      reportError(err, 'Save product');
      set((state) => ({
        products: state.products.map((p) => (p.id === id && p === updated ? product : p)),
      }));
    });
  },

  deleteProduct: (id) => {
    const product = get().products.find((p) => p.id === id);
    set((state) => ({
      products: state.products.filter((p) => p.id !== id),
      branchStocks: state.branchStocks.filter((bs) => bs.productId !== id),
    }));
    notifySuccess(`Product "${product?.name || ''}" permanently deleted.`, 'Products');
    void api.deleteProduct(id).catch((err) => {
      reportError(err, 'Delete product');
      if (product && !get().products.some((p) => p.id === id)) {
        set((state) => ({ products: [...state.products, product] }));
      }
    });
  },

  // Stock Management
  updateBranchStock: (productId, branchId, quantity, type, reason) => {
    const { branchStocks, currentUser, addStockMovement } = get();
    const existing = branchStocks.find(
      (bs) => bs.productId === productId && bs.branchId === branchId
    );

    const previousStock = existing ? existing.quantity : 0;
    let newStock: number;

    switch (type) {
      case 'sale':
        newStock = previousStock - quantity;
        break;
      case 'return':
      case 'transfer_in':
      case 'manual_add':
        newStock = previousStock + quantity;
        break;
      case 'transfer_out':
      case 'manual_reduce':
      case 'adjustment':
        newStock = quantity; // For adjustment, quantity is the new value
        break;
      default:
        newStock = previousStock + quantity;
    }

    const stockRow: BranchStock = existing
      ? { ...existing, quantity: newStock, lastUpdated: new Date().toISOString() }
      : {
          id: `bs-${Date.now()}`,
          productId,
          branchId,
          quantity: newStock,
          lastUpdated: new Date().toISOString(),
        };

    if (existing) {
      set((state) => ({
        branchStocks: state.branchStocks.map((bs) =>
          bs.productId === productId && bs.branchId === branchId
            ? { ...bs, quantity: newStock, lastUpdated: new Date().toISOString() }
            : bs
        ),
      }));
    } else {
      set((state) => ({
        branchStocks: [...state.branchStocks, stockRow],
      }));
    }

    void api.saveBranchStock(stockRow).catch((err) => reportError(err, 'Save stock'));

    addStockMovement({
      id: `sm-${Date.now()}`,
      productId,
      branchId,
      movementType: type,
      quantity: Math.abs(newStock - previousStock),
      previousStock,
      newStock,
      reason,
      userId: currentUser?.id || 'system',
      createdAt: new Date().toISOString(),
    });
  },

  addStockMovement: (movement) => {
    set((state) => ({
      stockMovements: [...state.stockMovements, movement],
    }));
    void api.saveStockMovement(movement).catch((err) => reportError(err, 'Save stock movement'));
  },

  saveBranchPrices: (productId, prices) => {
    const current = get().branchStocks;
    const now = new Date().toISOString();
    for (const [branchId, price] of Object.entries(prices)) {
      if (!price || (price.sellingPrice == null && price.buyingPrice == null)) continue;
      const existing = current.find((s) => s.productId === productId && s.branchId === branchId);
      const row: BranchStock = existing
        ? {
            ...existing,
            sellingPrice: price.sellingPrice != null ? price.sellingPrice : existing.sellingPrice,
            buyingPrice: price.buyingPrice != null ? price.buyingPrice : existing.buyingPrice,
            lastUpdated: now,
          }
        : {
            id: `bs-${Date.now()}-${productId}-${branchId}`,
            productId,
            branchId,
            quantity: 0,
            lastUpdated: now,
            sellingPrice: price.sellingPrice != null ? price.sellingPrice : undefined,
            buyingPrice: price.buyingPrice != null ? price.buyingPrice : undefined,
          };
      set((state) => ({
        branchStocks: existing
          ? state.branchStocks.map((bs) => (bs.id === existing.id ? { ...bs, ...row } : bs))
          : [...state.branchStocks, row],
      }));
      void api.saveBranchStock(row).catch((err) => reportError(err, 'Save branch price'));
    }
  },

  // Transfer Management
  createTransfer: (transfer) => {
    set((state) => ({
      stockTransfers: [...state.stockTransfers, transfer],
    }));
    notifySuccess('Stock transfer created.', 'Transfers');
    void api.saveTransfer(transfer).catch((err) => reportError(err, 'Save transfer'));
  },

  completeTransfer: (id, receivedQuantities) => {
    const { stockTransfers, updateBranchStock } = get();
    const transfer = stockTransfers.find((t) => t.id === id);
    if (!transfer) return;

    // Process each item
    transfer.items.forEach((item) => {
      const received = receivedQuantities[item.productId] || item.quantity;
      
      // Reduce stock from source branch
      updateBranchStock(
        item.productId,
        transfer.fromBranchId,
        received,
        'transfer_out',
        `Transfer to ${transfer.toBranchId}`
      );

      // Add stock to destination branch
      updateBranchStock(
        item.productId,
        transfer.toBranchId,
        received,
        'transfer_in',
        `Transfer from ${transfer.fromBranchId}`
      );
    });

    const updatedTransfer: StockTransfer = {
      ...transfer,
      status: 'completed',
      completedAt: new Date().toISOString(),
    };
    set((state) => ({
      stockTransfers: state.stockTransfers.map((t) =>
        t.id === id ? updatedTransfer : t
      ),
    }));
    notifySuccess('Transfer completed and stock updated.', 'Transfers');
    void api.saveTransfer(updatedTransfer).catch((err) => reportError(err, 'Save transfer'));
  },

  cancelTransfer: (id) => {
    const transfer = get().stockTransfers.find((t) => t.id === id);
    set((state) => ({
      stockTransfers: state.stockTransfers.map((t) =>
        t.id === id ? { ...t, status: 'cancelled' } : t
      ),
    }));
    notifySuccess('Transfer cancelled.', 'Transfers');
    if (transfer) {
      void api.saveTransfer({ ...transfer, status: 'cancelled' }).catch((err) => reportError(err, 'Save transfer'));
    }
  },

  // Sale Management
  createSale: (sale) => {
    const { updateBranchStock, addNotification, products, settings } = get();
    
    // Reduce stock for each item
    sale.items.forEach((item) => {
      updateBranchStock(
        item.productId,
        sale.branchId,
        item.quantity,
        'sale',
        `Sale ${sale.invoiceNumber}`
      );
    });

    set((state) => ({
      sales: [...state.sales, sale],
      // Update customer's total purchases (only for non-credit sales since credit adds it separately)
      customers: sale.customerId && sale.paymentMethod !== 'credit'
        ? state.customers.map((c) =>
            c.id === sale.customerId
              ? { ...c, totalPurchases: c.totalPurchases + sale.totalAmount }
              : c
          )
        : state.customers,
    }));

    // Check for low stock alerts
    sale.items.forEach((item) => {
      const product = products.find((p) => p.id === item.productId);
      const { branchStocks } = get();
      const stock = branchStocks.find(
        (bs) => bs.productId === item.productId && bs.branchId === sale.branchId
      );
      
      if (stock && product) {
        if (stock.quantity === 0) {
          addNotification({
            id: `notif-${Date.now()}`,
            type: 'out_of_stock',
            title: 'Out of Stock',
            message: `${product.name} is out of stock at ${sale.branchId === 'branch-1' ? 'Masindi' : 'Iganga'} Shop`,
            branchId: sale.branchId,
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        } else if (stock.quantity <= product.minimumStock) {
          addNotification({
            id: `notif-${Date.now() + 1}`,
            type: 'low_stock',
            title: 'Low Stock Alert',
            message: `${product.name} is running low at ${sale.branchId === 'branch-1' ? 'Masindi' : 'Iganga'} Shop (${stock.quantity} units remaining)`,
            branchId: sale.branchId,
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }

      // Large sale alert
      if (sale.totalAmount > 100000) {
        addNotification({
          id: `notif-${Date.now() + 2}`,
          type: 'large_sale',
          title: 'Large Sale Alert',
          message: `Sale of ${settings.currency} ${sale.totalAmount.toLocaleString()} recorded`,
          branchId: sale.branchId,
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    });

    void api.saveSale(sale).catch((err) => reportError(err, 'Save sale'));
    notifySuccess(`Sale ${sale.invoiceNumber} recorded.`, 'Sales');
  },

  returnSale: (saleId, reason, returnItems) => {
    const { sales, updateBranchStock } = get();
    const sale = sales.find((s) => s.id === saleId);
    if (!sale) return;

    // Create return record and restore stock
    returnItems.forEach((item) => {
      updateBranchStock(
        item.productId,
        sale.branchId,
        item.quantity,
        'return',
        `Return for ${sale.invoiceNumber}: ${reason}`
      );
    });

    const updatedSale: Sale = { ...sale, isReturned: true };
    set((state) => ({
      sales: state.sales.map((s) =>
        s.id === saleId ? updatedSale : s
      ),
    }));
    notifySuccess(`Sale ${sale.invoiceNumber} returned and stock restored.`, 'Sales');
    void api.saveSale(updatedSale).catch((err) => reportError(err, 'Save sale return'));
  },

  deleteSale: (saleId) => {
    const { sales, addAuditLog, currentUser, creditSales, updateBranchStock } = get();
    const sale = sales.find((s) => s.id === saleId);
    if (!sale) return;

    // Restore stock for every sold item (unless the sale was already returned).
    if (!sale.isReturned) {
      sale.items.forEach((item) => {
        updateBranchStock(
          item.productId,
          sale.branchId,
          item.quantity,
          'return',
          `Sale ${sale.invoiceNumber} deleted - stock restored`
        );
      });
    }

    // Reverse the customer total that was incremented at sale time.
    if (sale.customerId) {
      set((state) => ({
        customers: state.customers.map((c) =>
          c.id === sale.customerId
            ? { ...c, totalPurchases: Math.max(0, c.totalPurchases - sale.totalAmount) }
            : c
        ),
      }));
    }

    set((state) => ({ sales: state.sales.filter((s) => s.id !== saleId) }));
    notifySuccess(`Sale ${sale.invoiceNumber} deleted and stock restored.`, 'Sales');
    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'sale_deleted',
      module: 'sales',
      description: `Deleted sale ${sale.invoiceNumber} (${sale.totalAmount.toLocaleString()}) from history and restored stock`,
      userId: currentUser?.id || 'system',
      branchId: sale.branchId,
      createdAt: new Date().toISOString(),
    });
    if (creditSales) {
      set((state) => ({ creditSales: state.creditSales.filter((c) => c.saleId !== saleId) }));
    }
    void api.deleteSale(saleId).catch((err) => {
      reportError(err, 'Delete sale');
      set((state) => ({ sales: [...state.sales, sale] }));
      if (creditSales) {
        set((state) => ({ creditSales: [...state.creditSales, ...creditSales.filter((c) => c.saleId === saleId)] }));
      }
    });
  },

  // Notification Management
  markNotificationRead: (id) => {
    const notification = get().notifications.find((n) => n.id === id);
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
    if (notification) {
      void api.saveNotification({ ...notification, isRead: true }).catch((err) => reportError(err, 'Save notification'));
    }
  },

  markAllNotificationsRead: () => {
    const notifications = get().notifications;
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    notifications.forEach((n) => {
      if (!n.isRead) {
        void api.saveNotification({ ...n, isRead: true }).catch((err) => reportError(err, 'Save notification'));
      }
    });
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
    }));
    void api.saveNotification(notification).catch((err) => reportError(err, 'Save notification'));
  },

  // Audit Log
  addAuditLog: (log) => {
    set((state) => ({
      auditLogs: [log, ...state.auditLogs],
    }));
    void api.saveAuditLog(log).catch((err) => reportError(err, 'Save audit log'));
  },

  // Settings
  updateSettings: (newSettings) => {
    const merged: SystemSettings = { ...get().settings, ...newSettings };
    set({ settings: merged });
    notifySuccess('Settings saved.', 'Settings');
    void api.saveSettings(merged).catch((err) => reportError(err, 'Save settings'));
  },

  // Expense Management
  addExpense: (expense) => {
    set((state) => ({
      expenses: [...state.expenses, expense],
    }));
    notifySuccess(`Expense of ${expense.amount.toLocaleString()} recorded.`, 'Expenses');
    void api.saveExpense(expense).catch((err) => {
      reportError(err, 'Save expense');
      if (get().expenses.some((e) => e.id === expense.id)) {
        set((state) => ({ expenses: state.expenses.filter((e) => e.id !== expense.id) }));
      }
    });
  },

  updateExpense: (id, updates) => {
    const expense = get().expenses.find((e) => e.id === id);
    if (!expense) return;
    const updated = { ...expense, ...updates };
    set((state) => ({
      expenses: state.expenses.map((e) => (e.id === id ? updated : e)),
    }));
    notifySuccess('Expense updated.', 'Expenses');
    void api.saveExpense(updated).catch((err) => {
      reportError(err, 'Save expense');
      set((state) => ({
        expenses: state.expenses.map((e) => (e.id === id && e === updated ? expense : e)),
      }));
    });
  },

  deleteExpense: (id) => {
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
    notifySuccess('Expense deleted.', 'Expenses');
    void api.deleteExpense(id).catch((err) => reportError(err, 'Delete expense'));
  },

  // Credit Sale Management
  addCreditSale: (creditSale) => {
    set((state) => {
      const newCreditSales = [...state.creditSales, creditSale];
      const newCustomers = state.customers.map((c) => {
        if (c.id === creditSale.customerId) {
          return {
            ...c,
            creditBalance: c.creditBalance + creditSale.balance,
            totalPurchases: c.totalPurchases + creditSale.totalAmount,
          };
        }
        return c;
      });
      return {
        creditSales: newCreditSales,
        customers: newCustomers,
      };
    });
    notifySuccess(`Credit sale recorded (balance ${creditSale.balance.toLocaleString()}).`, 'Credit Sales');
    void api.saveCreditSale(creditSale).catch((err) => reportError(err, 'Save credit sale'));
  },

  updateCreditSalePayment: (id, amountPaid) => {
    const creditSale = get().creditSales.find((cs) => cs.id === id);
    set((state) => {
      const cs = state.creditSales.find((c) => c.id === id);
      if (!cs) return state;

      const newAmountPaid = cs.amountPaid + amountPaid;
      const newBalance = cs.totalAmount - newAmountPaid;

      return {
        creditSales: state.creditSales.map((c) => {
          if (c.id === id) {
            return {
              ...c,
              amountPaid: newAmountPaid,
              balance: newBalance,
              status: newBalance <= 0 ? 'paid' : 'partial',
              updatedAt: new Date().toISOString(),
            };
          }
          return c;
        }),
        customers: state.customers.map((c) => {
          if (c.id === creditSale?.customerId) {
            return {
              ...c,
              creditBalance: Math.max(0, c.creditBalance - amountPaid),
            };
          }
          return c;
        }),
      };
    });
    if (creditSale) {
      const newAmountPaid = creditSale.amountPaid + amountPaid;
      const newBalance = creditSale.totalAmount - newAmountPaid;
      notifySuccess(`Payment of ${amountPaid.toLocaleString()} recorded.`, 'Credit Sales');
      void api.saveCreditSale({
        ...creditSale,
        amountPaid: newAmountPaid,
        balance: newBalance,
        status: newBalance <= 0 ? 'paid' : 'partial',
        updatedAt: new Date().toISOString(),
      }).catch((err) => reportError(err, 'Save credit sale'));
    }
  },

  // Account Balance Management
  updateAccountBalance: (branchId, updates) => {
    const balance = get().accountBalances.find((ab) => ab.branchId === branchId);
    const merged: AccountBalance = balance
      ? { ...balance, ...updates, lastUpdated: new Date().toISOString() }
      : { id: `bal-${Date.now()}`, branchId, ...updates, lastUpdated: new Date().toISOString() } as AccountBalance;
    set((state) => ({
      accountBalances: state.accountBalances.map((ab) =>
        ab.branchId === branchId ? { ...ab, ...updates, lastUpdated: new Date().toISOString() } : ab
      ),
    }));
    notifySuccess('Branch balance updated.', 'Capital & Account');
    void api.saveAccountBalance(merged).catch((err) => reportError(err, 'Save balance'));
  },

  // Capital Management
  updateCapital: (branchId, updates) => {
    const capital = get().capitals.find((c) => c.branchId === branchId);
    const merged: Capital = capital
      ? { ...capital, ...updates, lastUpdated: new Date().toISOString() }
      : { id: `cap-${Date.now()}`, branchId, ...updates, lastUpdated: new Date().toISOString() } as Capital;
    set((state) => ({
      capitals: state.capitals.map((c) =>
        c.branchId === branchId ? { ...c, ...updates, lastUpdated: new Date().toISOString() } : c
      ),
    }));
    notifySuccess('Capital & account updated.', 'Capital & Account');
    void api.saveCapital(merged).catch((err) => reportError(err, 'Save capital'));
  },

  // Stock Request Management
  createStockRequest: (request) => {
    set((state) => ({
      stockRequests: [...state.stockRequests, request],
    }));
    notifySuccess(`Stock request ${request.requestNumber} submitted.`, 'Stock Requests');
    void api.saveStockRequest(request).catch((err) => reportError(err, 'Save stock request'));
  },

  approveStockRequest: (id, approvedBy) => {
    const request = get().stockRequests.find((sr) => sr.id === id);
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'approved', approvedBy, approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          : sr
      ),
    }));
    notifySuccess('Stock request approved.', 'Stock Requests');
    if (request) {
      void api.saveStockRequest({
        ...request,
        status: 'approved',
        approvedBy,
        approvedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }).catch((err) => reportError(err, 'Save stock request'));
    }
  },

  rejectStockRequest: (id, rejectedBy, reason) => {
    const request = get().stockRequests.find((sr) => sr.id === id);
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'rejected', approvedBy: rejectedBy, rejectionReason: reason, updatedAt: new Date().toISOString() }
          : sr
      ),
    }));
    notifySuccess('Stock request rejected.', 'Stock Requests');
    if (request) {
      void api.saveStockRequest({
        ...request,
        status: 'rejected',
        approvedBy: rejectedBy,
        rejectionReason: reason,
        updatedAt: new Date().toISOString(),
      }).catch((err) => reportError(err, 'Save stock request'));
    }
  },

  completeStockRequest: (id, addition) => {
    const request = get().stockRequests.find((sr) => sr.id === id);
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'completed', updatedAt: new Date().toISOString() }
          : sr
      ),
      stockAdditions: [...state.stockAdditions, addition],
    }));
    notifySuccess('Stock request marked as completed.', 'Stock Requests');
    if (request) {
      void api.saveStockRequest({ ...request, status: 'completed', updatedAt: new Date().toISOString() })
        .catch((err) => reportError(err, 'Save stock request'));
    }
    void api.saveStockAddition(addition).catch((err) => reportError(err, 'Save stock addition'));
  },

  addStockAddition: (addition) => {
    set((state) => ({
      stockAdditions: [addition, ...state.stockAdditions.filter((a) => a.id !== addition.id)],
    }));
    void api.saveStockAddition(addition).catch((err) => reportError(err, 'Save stock addition'));
  },

  deleteStockRequest: (id) => {
    const request = get().stockRequests.find((sr) => sr.id === id);
    if (!request) return;
    set((state) => ({
      stockRequests: state.stockRequests.filter((sr) => sr.id !== id),
    }));
    notifySuccess(`Stock request ${request.requestNumber} deleted.`, 'Stock Requests');
    void api.deleteStockRequest(id).catch((err) => reportError(err, 'Delete stock request'));
  },

  // ===== Cash Credits (cash taken out of the till) =====
  addCashCredit: (credit) => {
    set((state) => ({
      cashCredits: [credit, ...state.cashCredits],
    }));
    notifySuccess(`Cash credit of ${credit.amount.toLocaleString()} recorded.`, 'Cash Credits');
    void api.saveCashCredit(credit).catch((err) => {
      reportError(err, 'Save cash credit');
      if (get().cashCredits.some((cc) => cc.id === credit.id)) {
        set((state) => ({ cashCredits: state.cashCredits.filter((cc) => cc.id !== credit.id) }));
      }
    });
  },

  updateCashCredit: (id, updates) => {
    const credit = get().cashCredits.find((cc) => cc.id === id);
    if (!credit) return;
    const updated = { ...credit, ...updates, updatedAt: new Date().toISOString() };
    set((state) => ({
      cashCredits: state.cashCredits.map((cc) => (cc.id === id ? updated : cc)),
    }));
    notifySuccess('Cash credit updated.', 'Cash Credits');
    void api.saveCashCredit(updated).catch((err) => {
      reportError(err, 'Save cash credit');
      set((state) => ({
        cashCredits: state.cashCredits.map((cc) => (cc.id === id && cc === updated ? credit : cc)),
      }));
    });
  },

  deleteCashCredit: (id) => {
    set((state) => ({
      cashCredits: state.cashCredits.filter((cc) => cc.id !== id),
    }));
    notifySuccess('Cash credit deleted.', 'Cash Credits');
    void api.deleteCashCredit(id).catch((err) => reportError(err, 'Delete cash credit'));
  },

  repayCashCredit: (id, repayment) => {
    const credit = get().cashCredits.find((cc) => cc.id === id);
    set((state) => ({
      cashCredits: state.cashCredits.map((cc) => {
        if (cc.id !== id) return cc;
        const amountRepaid = Math.min(cc.amount, cc.amountRepaid + repayment.amount);
        const balance = Math.max(0, cc.amount - amountRepaid);
        return {
          ...cc,
          amountRepaid,
          balance,
          status: balance <= 0 ? 'settled' : 'partial',
          repayments: [...cc.repayments, repayment],
          updatedAt: new Date().toISOString(),
        } as CashCredit;
      }),
    }));
    notifySuccess(`Repayment of ${repayment.amount.toLocaleString()} recorded.`, 'Cash Credits');
    if (credit) {
      const amountRepaid = Math.min(credit.amount, credit.amountRepaid + repayment.amount);
      const balance = Math.max(0, credit.amount - amountRepaid);
      void api.saveCashCredit({
        ...credit,
        amountRepaid,
        balance,
        status: balance <= 0 ? 'settled' : 'partial',
        repayments: [...credit.repayments, repayment],
        updatedAt: new Date().toISOString(),
      }).catch((err) => reportError(err, 'Save cash credit'));
    }
  },

  getCashCreditOutstanding: (branchId) => {
    const list = get().cashCredits;
    return list
      .filter((cc) => !branchId || cc.branchId === branchId)
      .reduce((sum, cc) => sum + cc.balance, 0);
  },

  // Quick Sale Buttons
  addQuickSaleButton: (button) => {
    set((state) => ({
      quickSaleButtons: [...state.quickSaleButtons, button],
    }));
    notifySuccess(`Quick sale button "${button.label}" created.`, 'Quick Sales');
    void api.saveQuickSaleButton(button).catch((err) => {
      reportError(err, 'Save quick sale button');
      if (get().quickSaleButtons.some((qb) => qb.id === button.id)) {
        set((state) => ({ quickSaleButtons: state.quickSaleButtons.filter((qb) => qb.id !== button.id) }));
      }
    });
  },

  updateQuickSaleButton: (id, updates) => {
    const button = get().quickSaleButtons.find((qb) => qb.id === id);
    if (!button) return;
    const updated = { ...button, ...updates };
    set((state) => ({
      quickSaleButtons: state.quickSaleButtons.map((qb) => (qb.id === id ? updated : qb)),
    }));
    notifySuccess(`Quick sale button "${updated.label}" updated.`, 'Quick Sales');
    void api.saveQuickSaleButton(updated).catch((err) => {
      reportError(err, 'Save quick sale button');
      set((state) => ({
        quickSaleButtons: state.quickSaleButtons.map((qb) => (qb.id === id && qb === updated ? button : qb)),
      }));
    });
  },

  deleteQuickSaleButton: (id) => {
    const button = get().quickSaleButtons.find((qb) => qb.id === id);
    set((state) => ({
      quickSaleButtons: state.quickSaleButtons.filter((qb) => qb.id !== id),
    }));
    notifySuccess(`Quick sale button "${button?.label || ''}" deleted.`, 'Quick Sales');
    void api.deleteQuickSaleButton(id).catch((err) => reportError(err, 'Delete quick sale button'));
  },

  executeQuickSale: (button, branchId, userId) => {
    const { products, branchStocks, createSale, addAuditLog } = get();

    // 1. Resolve products and validate stock BEFORE anything is written
    const resolvedItems: {
      product: Product;
      quantity: number;
      unitPrice: number;
      discount: number;
      vatAmount: number;
      total: number;
    }[] = [];

    for (const item of button.items) {
      const product = products.find((p) => p.id === item.productId);
      if (!product || !product.isActive) {
        return { ok: false, message: `Product is unavailable for "${button.label}".` };
      }
      const stock = branchStocks.find(
        (bs) => bs.productId === item.productId && bs.branchId === branchId
      );
      const available = stock?.quantity || 0;
      if (item.quantity > available) {
        return {
          ok: false,
          message: `Not enough stock for ${product.name} (${available} available, ${item.quantity} needed).`,
        };
      }
      const unitPrice = stock?.sellingPrice ?? product.sellingPrice;
      const itemNet = unitPrice * item.quantity;
      const vatAmount = Math.round((itemNet * product.vatPercent) / 100);
      resolvedItems.push({
        product,
        quantity: item.quantity,
        unitPrice,
        discount: 0,
        vatAmount,
        total: Math.round(itemNet) + vatAmount,
      });
    }

    // 2. Build the sale (cash, paid in full)
    const now = Date.now();
    const subtotal = Math.round(
      resolvedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
    );
    const totalVat = resolvedItems.reduce((sum, i) => sum + i.vatAmount, 0);
    const totalAmount = subtotal + totalVat;
    const profit = Math.round(
      resolvedItems.reduce(
        (sum, i) => sum + (i.unitPrice - (i.product.buyingPrice ?? 0)) * i.quantity,
        0
      )
    );

    const sale: Sale = {
      id: `sale-${now}`,
      invoiceNumber: generateInvoiceNumber(branchId),
      branchId,
      userId,
      items: resolvedItems.map((i, idx) => ({
        id: `si-${now}-${idx}`,
        productId: i.product.id,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        discount: 0,
        vatAmount: i.vatAmount,
        total: i.total,
      })),
      subtotal,
      totalDiscount: 0,
      totalVat,
      totalAmount,
      amountPaid: totalAmount,
      balance: 0,
      paymentMethod: 'cash',
      profit,
      createdAt: new Date(now).toISOString(),
      isReturned: false,
    };

    // 3. createSale deducts branch stock, writes sales history,
    //    and triggers low-stock / out-of-stock / large-sale notifications
    createSale(sale);

    // 4. Audit trail
    addAuditLog({
      id: `log-${now}`,
      action: 'sale_created',
      module: 'sales',
      description: `Quick sale "${button.label}" — ${sale.invoiceNumber} for ${sale.totalAmount}`,
      userId,
      branchId,
      createdAt: new Date(now).toISOString(),
      metadata: { saleId: sale.id, quickButtonId: button.id },
    });

    return { ok: true, message: `${button.label} sold — ${sale.invoiceNumber}`, sale };
  },

  // Helper Functions
  getBranchStock: (productId, branchId) => {
    return get().branchStocks.find(
      (bs) => bs.productId === productId && bs.branchId === branchId
    );
  },

  getBranchStocks: (branchId) => {
    return get().branchStocks.filter((bs) => bs.branchId === branchId);
  },

  getProductById: (id) => {
    return get().products.find((p) => p.id === id);
  },

  getBranchById: (id) => {
    return get().branches.find((b) => b.id === id);
  },

  getUserById: (id) => {
    return get().users.find((u) => u.id === id);
  },

  getCategoryById: (id) => {
    return get().categories.find((c) => c.id === id);
  },

  getSupplierById: (id) => {
    return get().suppliers.find((s) => s.id === id);
  },

  getCustomerById: (id) => {
    return get().customers.find((c) => c.id === id);
  },

  getUnreadNotificationCount: () => {
    return get().notifications.filter((n) => !n.isRead).length;
  },
}));

// When a session is restored from sessionStorage (e.g. after a page reload),
// pull the real data from Supabase instead of showing the in-memory seed.
if (storedAuth.isAuthenticated) {
  void useStore.getState().refreshData().catch(() => {
    // Non-fatal: the app still works, retried on next login/reload.
  });
}
