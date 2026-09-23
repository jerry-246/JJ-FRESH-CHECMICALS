import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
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
  SaleReturn,
} from '../types';
import {
  users as seedUsers,
  branches as seedBranches,
  categories as seedCategories,
  suppliers as seedSuppliers,
  customers as seedCustomers,
  products as seedProducts,
  branchStocks as seedBranchStocks,
  sales as seedSales,
  stockTransfers as seedTransfers,
  notifications as seedNotifications,
  auditLogs as seedAuditLogs,
  defaultSettings,
  expenses as seedExpenses,
  creditSales as seedCreditSales,
  accountBalances as seedAccountBalances,
  capitals as seedCapitals,
  stockRequests as seedStockRequests,
  stockAdditions as seedStockAdditions,
} from '../data/seedData';
import { api, clearApiTokens } from '../services/api';
import { isSupabaseConfigured } from '../services/supabase';

const sync = (op: Promise<unknown>) => {
  if (isSupabaseConfigured) op.catch((e) => console.warn('Supabase sync failed:', e));
};

interface POSState {
  // Auth
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;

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

  // User Management
  addUser: (user: User) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deactivateUser: (id: string) => void;

  // Category Management
  addCategory: (category: Category) => void;
  updateCategory: (id: string, updates: Partial<Category>) => void;

  // Supplier Management
  addSupplier: (supplier: Supplier) => void;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;

  // Customer Management
  addCustomer: (customer: Customer) => void;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;

  // Product Management
  addProduct: (product: Product) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deactivateProduct: (id: string) => void;

  // Stock Management
  updateBranchStock: (productId: string, branchId: string, quantity: number, type: StockMovement['movementType'], reason: string) => void;
  addStockMovement: (movement: StockMovement) => void;

  // Transfer Management
  createTransfer: (transfer: StockTransfer) => void;
  completeTransfer: (id: string, receivedQuantities: Record<string, number>) => void;
  cancelTransfer: (id: string) => void;

  // Sale Management
  createSale: (sale: Sale) => void;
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

export const useStore = create<POSState>()(
  persist(
    (set, get) => ({
  // Initial Auth State
  currentUser: null,
  isAuthenticated: false,

  // Initial Data
  users: seedUsers,
  branches: seedBranches,
  categories: seedCategories,
  suppliers: seedSuppliers,
  customers: seedCustomers,
  products: seedProducts,
  branchStocks: seedBranchStocks,
  stockMovements: [],
  sales: seedSales,
  stockTransfers: seedTransfers,
  notifications: seedNotifications,
  auditLogs: seedAuditLogs,
  settings: defaultSettings,
  expenses: seedExpenses,
  creditSales: seedCreditSales,
  accountBalances: seedAccountBalances,
  capitals: seedCapitals,
  stockRequests: seedStockRequests,
  stockAdditions: seedStockAdditions,

  // Auth Actions
  login: async (username: string, password: string) => {
    // First try the Django backend. If it is offline, fall back to local demo mode.
    try {
      const user = await api.login(username, password);
      const data = await api.loadAll();
      set({ ...data, currentUser: user, isAuthenticated: true });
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
    } catch (error) {
      console.warn('Backend login failed; using local fallback.', error);
    }

    useStore.persist.rehydrate();
    const { users, addAuditLog } = get();
    const user = users.find((u) => u.username === username && u.password === password && u.isActive);

    if (user) {
      set({ currentUser: user, isAuthenticated: true });
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'login',
        module: 'auth',
        description: `${user.firstName} ${user.lastName} logged in locally`,
        userId: user.id,
        branchId: user.branchId || undefined,
        createdAt: new Date().toISOString(),
      });
      return true;
    }

    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'failed_login',
      module: 'auth',
      description: `Failed login attempt for username: ${username}`,
      userId: 'unknown',
      createdAt: new Date().toISOString(),
    });
    return false;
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
    set({ currentUser: null, isAuthenticated: false });
  },

  // User Management
  addUser: (user) => {
    set((state) => ({
      users: [...state.users, user],
    }));
    sync(api.saveUser(user));
  },

  updateUser: (id, updates) => {
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? { ...u, ...updates } : u)),
    }));
    const user = get().users.find((u) => u.id === id);
    if (user) sync(api.saveUser(user));
  },

  deactivateUser: (id) => {
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, isActive: false } : u
      ),
    }));
    const user = get().users.find((u) => u.id === id);
    if (user) sync(api.saveUser(user));
  },

  // Category Management
  addCategory: (category) => {
    set((state) => ({
      categories: [...state.categories, category],
    }));
    sync(api.saveCategory(category));
  },

  updateCategory: (id, updates) => {
    set((state) => ({
      categories: state.categories.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
    const category = get().categories.find((c) => c.id === id);
    if (category) sync(api.saveCategory(category));
  },

  // Supplier Management
  addSupplier: (supplier) => {
    set((state) => ({
      suppliers: [...state.suppliers, supplier],
    }));
    sync(api.saveSupplier(supplier));
  },

  updateSupplier: (id, updates) => {
    set((state) => ({
      suppliers: state.suppliers.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    }));
    const supplier = get().suppliers.find((s) => s.id === id);
    if (supplier) sync(api.saveSupplier(supplier));
  },

  // Customer Management
  addCustomer: (customer) => {
    set((state) => ({
      customers: [...state.customers, customer],
    }));
    sync(api.saveCustomer(customer));
  },

  updateCustomer: (id, updates) => {
    set((state) => ({
      customers: state.customers.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    }));
    const customer = get().customers.find((c) => c.id === id);
    if (customer) sync(api.saveCustomer(customer));
  },

  // Product Management
  addProduct: (product) => {
    set((state) => ({
      products: [...state.products, product],
    }));
    sync(api.saveProduct(product));
  },

  updateProduct: (id, updates) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    }));
    const product = get().products.find((p) => p.id === id);
    if (product) sync(api.saveProduct(product));
  },

  deactivateProduct: (id) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, isActive: false } : p
      ),
    }));
    const product = get().products.find((p) => p.id === id);
    if (product) sync(api.saveProduct(product));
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
        branchStocks: [
          ...state.branchStocks,
          {
            id: `bs-${Date.now()}`,
            productId,
            branchId,
            quantity: newStock,
            lastUpdated: new Date().toISOString(),
          },
        ],
      }));
    }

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

    const updatedStock = get().branchStocks.find(
      (bs) => bs.productId === productId && bs.branchId === branchId
    );
    if (updatedStock) sync(api.saveBranchStock(updatedStock));
  },

  addStockMovement: (movement) => {
    set((state) => ({
      stockMovements: [...state.stockMovements, movement],
    }));
    sync(api.saveStockMovement(movement));
  },

  // Transfer Management
  createTransfer: (transfer) => {
    set((state) => ({
      stockTransfers: [...state.stockTransfers, transfer],
    }));
    sync(api.saveTransfer(transfer));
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

    set((state) => ({
      stockTransfers: state.stockTransfers.map((t) =>
        t.id === id
          ? { ...t, status: 'completed', completedAt: new Date().toISOString() }
          : t
      ),
    }));

    const completedTransfer = get().stockTransfers.find((t) => t.id === id);
    if (completedTransfer) sync(api.saveTransfer(completedTransfer));
  },

  cancelTransfer: (id) => {
    set((state) => ({
      stockTransfers: state.stockTransfers.map((t) =>
        t.id === id ? { ...t, status: 'cancelled' } : t
      ),
    }));
    const cancelledTransfer = get().stockTransfers.find((t) => t.id === id);
    if (cancelledTransfer) sync(api.saveTransfer(cancelledTransfer));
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

    sync(api.saveSale(sale));
    if (sale.customerId && sale.paymentMethod !== 'credit') {
      const customer = get().customers.find((c) => c.id === sale.customerId);
      if (customer) sync(api.saveCustomer(customer));
    }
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

    set((state) => ({
      sales: state.sales.map((s) =>
        s.id === saleId ? { ...s, isReturned: true } : s
      ),
    }));

    const returnRecord: SaleReturn = {
      id: `rtn-${Date.now()}`,
      saleId,
      branchId: sale.branchId,
      reason,
      items: returnItems.map((i) => ({
        saleItemId: '',
        productId: i.productId,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
        refundAmount: i.quantity * i.unitPrice,
      })),
      totalRefund: returnItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0),
      processedBy: get().currentUser?.id || '',
      createdAt: new Date().toISOString(),
    };
    sync(api.saveSaleReturn(returnRecord));
    const updatedSale = get().sales.find((s) => s.id === saleId);
    if (updatedSale) sync(api.saveSale(updatedSale));
  },

  // Notification Management
  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
    const notification = get().notifications.find((n) => n.id === id);
    if (notification) sync(api.saveNotification(notification));
  },

  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    get().notifications.forEach((n) => sync(api.saveNotification(n)));
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
    }));
    sync(api.saveNotification(notification));
  },

  // Audit Log
  addAuditLog: (log) => {
    set((state) => ({
      auditLogs: [log, ...state.auditLogs],
    }));
    sync(api.saveAuditLog(log));
  },

  // Settings
  updateSettings: (newSettings) => {
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    }));
    sync(api.saveSettings(get().settings));
  },

  // Expense Management
  addExpense: (expense) => {
    set((state) => ({
      expenses: [...state.expenses, expense],
    }));
    sync(api.saveExpense(expense));
  },

  updateExpense: (id, updates) => {
    set((state) => ({
      expenses: state.expenses.map((e) =>
        e.id === id ? { ...e, ...updates } : e
      ),
    }));
    const expense = get().expenses.find((e) => e.id === id);
    if (expense) sync(api.saveExpense(expense));
  },

  deleteExpense: (id) => {
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
    sync(api.deleteExpense(id));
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
    sync(api.saveCreditSale(creditSale));
    const customer = get().customers.find((c) => c.id === creditSale.customerId);
    if (customer) sync(api.saveCustomer(customer));
  },

  updateCreditSalePayment: (id, amountPaid) => {
    set((state) => {
      const creditSale = state.creditSales.find((cs) => cs.id === id);
      if (!creditSale) return state;

      // Calculate new balance for the credit sale
      const newAmountPaid = creditSale.amountPaid + amountPaid;
      const newBalance = creditSale.totalAmount - newAmountPaid;

      return {
        creditSales: state.creditSales.map((cs) => {
          if (cs.id === id) {
            return {
              ...cs,
              amountPaid: newAmountPaid,
              balance: newBalance,
              status: newBalance <= 0 ? 'paid' : 'partial',
              updatedAt: new Date().toISOString(),
            };
          }
          return cs;
        }),
        // Reduce the customer's credit balance by the payment amount
        customers: state.customers.map((c) => {
          if (c.id === creditSale.customerId) {
            return {
              ...c,
              creditBalance: Math.max(0, c.creditBalance - amountPaid),
            };
          }
          return c;
        }),
      };
    });
    const updatedCredit = get().creditSales.find((cs) => cs.id === id);
    if (updatedCredit) sync(api.saveCreditSale(updatedCredit));
    const creditCustomer = get().customers.find(
      (c) => c.id === updatedCredit?.customerId
    );
    if (creditCustomer) sync(api.saveCustomer(creditCustomer));
  },

  // Account Balance Management
  updateAccountBalance: (branchId, updates) => {
    set((state) => ({
      accountBalances: state.accountBalances.map((ab) =>
        ab.branchId === branchId ? { ...ab, ...updates, lastUpdated: new Date().toISOString() } : ab
      ),
    }));
    const balance = get().accountBalances.find((ab) => ab.branchId === branchId);
    if (balance) sync(api.saveAccountBalance(balance));
  },

  // Capital Management
  updateCapital: (branchId, updates) => {
    set((state) => ({
      capitals: state.capitals.map((c) =>
        c.branchId === branchId ? { ...c, ...updates, lastUpdated: new Date().toISOString() } : c
      ),
    }));
    const capital = get().capitals.find((c) => c.branchId === branchId);
    if (capital) sync(api.saveCapital(capital));
  },

  // Stock Request Management
  createStockRequest: (request) => {
    set((state) => ({
      stockRequests: [...state.stockRequests, request],
    }));
    sync(api.saveStockRequest(request));
  },

  approveStockRequest: (id, approvedBy) => {
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'approved', approvedBy, approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          : sr
      ),
    }));
    const request = get().stockRequests.find((sr) => sr.id === id);
    if (request) sync(api.saveStockRequest(request));
  },

  rejectStockRequest: (id, rejectedBy, reason) => {
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'rejected', approvedBy: rejectedBy, rejectionReason: reason, updatedAt: new Date().toISOString() }
          : sr
      ),
    }));
    const request = get().stockRequests.find((sr) => sr.id === id);
    if (request) sync(api.saveStockRequest(request));
  },

  completeStockRequest: (id, addition) => {
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'completed', updatedAt: new Date().toISOString() }
          : sr
      ),
      stockAdditions: [...state.stockAdditions, addition],
    }));
    sync(api.saveStockAddition(addition));
    const request = get().stockRequests.find((sr) => sr.id === id);
    if (request) sync(api.saveStockRequest(request));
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
}),
    {
      name: 'jj-fresh-pos-storage',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      // Persist session + data. Authentication is kept so refresh does not log you out.
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAuthenticated: state.isAuthenticated,
        users: state.users,
        branches: state.branches,
        categories: state.categories,
        suppliers: state.suppliers,
        customers: state.customers,
        products: state.products,
        branchStocks: state.branchStocks,
        stockMovements: state.stockMovements,
        sales: state.sales,
        stockTransfers: state.stockTransfers,
        notifications: state.notifications,
        auditLogs: state.auditLogs,
        settings: state.settings,
        expenses: state.expenses,
        creditSales: state.creditSales,
        accountBalances: state.accountBalances,
        capitals: state.capitals,
        stockRequests: state.stockRequests,
        stockAdditions: state.stockAdditions,
      }),
      // Merge persisted state over initial seed state (persisted wins)
      merge: (persistedState, currentState) => {
        const persisted = (persistedState || {}) as Partial<POSState>;
        return {
          ...currentState,
          ...persisted,
        };
      },
    }
  )
);
