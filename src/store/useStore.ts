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
  QuickSaleButton,
  CashCredit,
  CashCreditRepayment,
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
  quickSaleButtons as seedQuickSaleButtons,
  cashCredits as seedCashCredits,
  generateInvoiceNumber,
} from '../data/seedData';
import { api, clearApiTokens } from '../services/api';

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
  quickSaleButtons: QuickSaleButton[];
  cashCredits: CashCredit[];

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
  quickSaleButtons: seedQuickSaleButtons,
  cashCredits: seedCashCredits,

  // Auth Actions
  login: async (username: string, password: string) => {
    // First try the Supabase backend. If it is offline, fall back to local demo mode.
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
  addUser: (user) =>
    set((state) => ({
      users: [...state.users, user],
    })),

  updateUser: (id, updates) =>
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? { ...u, ...updates } : u)),
    })),

  deactivateUser: (id) =>
    set((state) => ({
      users: state.users.map((u) =>
        u.id === id ? { ...u, isActive: false } : u
      ),
    })),

  // Category Management
  addCategory: (category) =>
    set((state) => ({
      categories: [...state.categories, category],
    })),

  updateCategory: (id, updates) =>
    set((state) => ({
      categories: state.categories.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    })),

  // Supplier Management
  addSupplier: (supplier) =>
    set((state) => ({
      suppliers: [...state.suppliers, supplier],
    })),

  updateSupplier: (id, updates) =>
    set((state) => ({
      suppliers: state.suppliers.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    })),

  // Customer Management
  addCustomer: (customer) =>
    set((state) => ({
      customers: [...state.customers, customer],
    })),

  updateCustomer: (id, updates) =>
    set((state) => ({
      customers: state.customers.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      ),
    })),

  // Product Management
  addProduct: (product) =>
    set((state) => ({
      products: [...state.products, product],
    })),

  updateProduct: (id, updates) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...updates } : p
      ),
    })),

  deactivateProduct: (id) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, isActive: false } : p
      ),
    })),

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
  },

  addStockMovement: (movement) =>
    set((state) => ({
      stockMovements: [...state.stockMovements, movement],
    })),

  // Transfer Management
  createTransfer: (transfer) =>
    set((state) => ({
      stockTransfers: [...state.stockTransfers, transfer],
    })),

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
  },

  cancelTransfer: (id) =>
    set((state) => ({
      stockTransfers: state.stockTransfers.map((t) =>
        t.id === id ? { ...t, status: 'cancelled' } : t
      ),
    })),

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
  },

  // Notification Management
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    })),

  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
    })),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),

  // Audit Log
  addAuditLog: (log) =>
    set((state) => ({
      auditLogs: [log, ...state.auditLogs],
    })),

  // Settings
  updateSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),

  // Expense Management
  addExpense: (expense) =>
    set((state) => ({
      expenses: [...state.expenses, expense],
    })),

  updateExpense: (id, updates) =>
    set((state) => ({
      expenses: state.expenses.map((e) =>
        e.id === id ? { ...e, ...updates } : e
      ),
    })),

  deleteExpense: (id) =>
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    })),

  // Credit Sale Management
  addCreditSale: (creditSale) =>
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
    }),

  updateCreditSalePayment: (id, amountPaid) =>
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
    }),

  // Account Balance Management
  updateAccountBalance: (branchId, updates) =>
    set((state) => ({
      accountBalances: state.accountBalances.map((ab) =>
        ab.branchId === branchId ? { ...ab, ...updates, lastUpdated: new Date().toISOString() } : ab
      ),
    })),

  // Capital Management
  updateCapital: (branchId, updates) =>
    set((state) => ({
      capitals: state.capitals.map((c) =>
        c.branchId === branchId ? { ...c, ...updates, lastUpdated: new Date().toISOString() } : c
      ),
    })),

  // Stock Request Management
  createStockRequest: (request) =>
    set((state) => ({
      stockRequests: [...state.stockRequests, request],
    })),

  approveStockRequest: (id, approvedBy) =>
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'approved', approvedBy, approvedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          : sr
      ),
    })),

  rejectStockRequest: (id, rejectedBy, reason) =>
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'rejected', approvedBy: rejectedBy, rejectionReason: reason, updatedAt: new Date().toISOString() }
          : sr
      ),
    })),

  completeStockRequest: (id, addition) =>
    set((state) => ({
      stockRequests: state.stockRequests.map((sr) =>
        sr.id === id
          ? { ...sr, status: 'completed', updatedAt: new Date().toISOString() }
          : sr
      ),
      stockAdditions: [...state.stockAdditions, addition],
    })),

  // ===== Cash Credits (cash taken out of the till) =====
  addCashCredit: (credit) =>
    set((state) => ({
      cashCredits: [credit, ...state.cashCredits],
    })),

  updateCashCredit: (id, updates) =>
    set((state) => ({
      cashCredits: state.cashCredits.map((cc) =>
        cc.id === id ? { ...cc, ...updates, updatedAt: new Date().toISOString() } : cc
      ),
    })),

  deleteCashCredit: (id) =>
    set((state) => ({
      cashCredits: state.cashCredits.filter((cc) => cc.id !== id),
    })),

  repayCashCredit: (id, repayment) =>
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
    })),

  getCashCreditOutstanding: (branchId) => {
    const list = get().cashCredits;
    return list
      .filter((cc) => !branchId || cc.branchId === branchId)
      .reduce((sum, cc) => sum + cc.balance, 0);
  },

  // Quick Sale Buttons
  addQuickSaleButton: (button) =>
    set((state) => ({
      quickSaleButtons: [...state.quickSaleButtons, button],
    })),

  updateQuickSaleButton: (id, updates) =>
    set((state) => ({
      quickSaleButtons: state.quickSaleButtons.map((qb) =>
        qb.id === id ? { ...qb, ...updates } : qb
      ),
    })),

  deleteQuickSaleButton: (id) =>
    set((state) => ({
      quickSaleButtons: state.quickSaleButtons.filter((qb) => qb.id !== id),
    })),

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
      const itemNet = product.sellingPrice * item.quantity;
      const vatAmount = Math.round((itemNet * product.vatPercent) / 100);
      resolvedItems.push({
        product,
        quantity: item.quantity,
        unitPrice: product.sellingPrice,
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
        (sum, i) => sum + (i.unitPrice - i.product.buyingPrice) * i.quantity,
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
}),
    {
      name: 'jj-fresh-pos-storage',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      // Don't persist current user/authentication - require login each session
      partialize: (state) => ({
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
        quickSaleButtons: state.quickSaleButtons,
        cashCredits: state.cashCredits,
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
