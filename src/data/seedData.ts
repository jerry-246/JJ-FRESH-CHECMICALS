import {
  User,
  Branch,
  Category,
  Supplier,
  Customer,
  Product,
  BranchStock,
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
} from '../types';

// ============================================
// SYSTEM SETTINGS
// ============================================
export const DEFAULT_SECURITY_QUESTION = "Your mother's maiden name?";

export const defaultSettings: SystemSettings = {
  businessName: 'JJ Fresh Chemicals',
  businessAddress: 'Plot 45, Kampala Road, Uganda',
  businessPhone: '+256 700 123456',
  businessEmail: 'info@jjfreshchemicals.ug',
  logoUrl: '',
  taxRate: 18,
  currency: 'UGX',
  lowStockThreshold: 20,
  receiptFooter: 'Thank you for shopping with JJ Fresh Chemicals! Visit us again.',
};

// ============================================
// BRANCHES
// ============================================
export const branches: Branch[] = [
  {
    id: 'branch-1',
    name: 'Masindi Shop',
    address: '123 Masindi Main Street, Masindi',
    phone: '+256 701 111111',
    email: 'masindi@quickmart.ug',
    manager: 'John Okello',
    isActive: true,
    createdAt: '2024-01-15T08:00:00Z',
  },
  {
    id: 'branch-2',
    name: 'Iganga Shop',
    address: '45 Iganga Town Square, Iganga',
    phone: '+256 702 222222',
    email: 'iganga@quickmart.ug',
    manager: 'Mary Nambi',
    isActive: true,
    createdAt: '2024-02-01T08:00:00Z',
  },
];

// ============================================
// USERS
// ============================================
export const users: User[] = [
  {
    id: 'user-1',
    username: 'jerry',
    email: 'jerry@jjfreshchemicals.ug',
    password: '1234',
    firstName: 'Jerry',
    lastName: 'Admin',
    role: 'admin',
    branchId: null,
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
    securityQuestion: DEFAULT_SECURITY_QUESTION,
    securityAnswer: '1234',
  },
  {
    id: 'user-2',
    username: 'juliet',
    email: 'juliet@jjfreshchemicals.ug',
    password: '1234',
    firstName: 'Juliet',
    lastName: 'Admin',
    role: 'admin',
    branchId: null,
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
    securityQuestion: DEFAULT_SECURITY_QUESTION,
    securityAnswer: '1234',
  },
  {
    id: 'user-3',
    username: 'sarah',
    email: 'sarah@jjfreshchemicals.ug',
    password: '1234',
    firstName: 'Sarah',
    lastName: 'Auma',
    role: 'cashier',
    branchId: 'branch-1',
    isActive: true,
    createdAt: '2024-01-20T08:00:00Z',
    securityQuestion: DEFAULT_SECURITY_QUESTION,
    securityAnswer: '1234',
  },
  {
    id: 'user-4',
    username: 'peter',
    email: 'peter@jjfreshchemicals.ug',
    password: '1234',
    firstName: 'Peter',
    lastName: 'Kizza',
    role: 'cashier',
    branchId: 'branch-2',
    isActive: true,
    createdAt: '2024-02-05T08:00:00Z',
    securityQuestion: DEFAULT_SECURITY_QUESTION,
    securityAnswer: '1234',
  },
];

// ============================================
// CATEGORIES
// ============================================
export const categories: Category[] = [
  { id: 'cat-1', name: 'Chemical', description: 'Chemical products for industrial and household use', isActive: true },
  { id: 'cat-2', name: 'Bottles', description: 'Various types of bottles and containers', isActive: true },
  { id: 'cat-3', name: 'Tins', description: 'Metal tins and cans', isActive: true },
  { id: 'cat-4', name: 'Kaveras', description: 'Kaveras and related products', isActive: true },
  { id: 'cat-5', name: 'Drinks', description: 'Beverages and refreshments', isActive: true },
  { id: 'cat-6', name: 'Others', description: 'Other products not categorized', isActive: true },
];

// ============================================
// SUPPLIERS
// ============================================
export const suppliers: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Uganda Sugar Industries',
    contactPerson: 'James Mukasa',
    phone: '+256 770 333333',
    email: 'sales@ugandasugar.com',
    address: 'Jinja Industrial Area',
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'sup-2',
    name: 'Coca-Cola Beverages Uganda',
    contactPerson: 'Grace Nakamya',
    phone: '+256 770 444444',
    email: 'orders@ccbu.ug',
    address: 'Namanve Industrial Park',
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'sup-3',
    name: 'Unilever Uganda',
    contactPerson: 'David Ssempijja',
    phone: '+256 770 555555',
    email: 'trade@unilever.ug',
    address: 'Port Bell Road, Kampala',
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'sup-4',
    name: 'Mukwano Industries',
    contactPerson: 'Alice Birungi',
    phone: '+256 770 666666',
    email: 'wholesale@mukwano.com',
    address: 'Kabalagala, Kampala',
    isActive: true,
    createdAt: '2024-01-01T00:00:00Z',
  },
];

// ============================================
// PRODUCTS
// ============================================
export const products: Product[] = [
  {
    id: 'prod-1',
    name: 'Bleach Chemical 5L',
    sku: 'SKU-001',
    barcode: '6001234567001',
    categoryId: 'cat-1',
    supplierId: 'sup-1',
    description: 'Industrial bleach chemical',
    buyingPrice: 15000,
    sellingPrice: 22000,
    vatPercent: 18,
    minimumStock: 30,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-2',
    name: 'Detergent Powder 2kg',
    sku: 'SKU-002',
    barcode: '6001234567002',
    categoryId: 'cat-1',
    supplierId: 'sup-4',
    description: 'Washing detergent powder',
    buyingPrice: 12000,
    sellingPrice: 18000,
    vatPercent: 18,
    minimumStock: 40,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-3',
    name: 'Plastic Bottle 1L',
    sku: 'SKU-003',
    barcode: '6001234567003',
    categoryId: 'cat-2',
    supplierId: 'sup-1',
    description: 'Clear plastic bottle 1 liter',
    buyingPrice: 2500,
    sellingPrice: 4000,
    vatPercent: 0,
    minimumStock: 100,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-4',
    name: 'Glass Bottle 500ml',
    sku: 'SKU-004',
    barcode: '6001234567004',
    categoryId: 'cat-2',
    supplierId: 'sup-2',
    description: 'Clear glass bottle',
    buyingPrice: 3000,
    sellingPrice: 5000,
    vatPercent: 0,
    minimumStock: 80,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-5',
    name: 'Soda Tin 330ml',
    sku: 'SKU-005',
    barcode: '6001234567005',
    categoryId: 'cat-3',
    supplierId: 'sup-2',
    description: 'Aluminum soda tin',
    buyingPrice: 1000,
    sellingPrice: 1500,
    vatPercent: 18,
    minimumStock: 200,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-6',
    name: 'Paint Tin 1 Gallon',
    sku: 'SKU-006',
    barcode: '6001234567006',
    categoryId: 'cat-3',
    supplierId: 'sup-3',
    description: 'Empty paint tin container',
    buyingPrice: 8000,
    sellingPrice: 12000,
    vatPercent: 0,
    minimumStock: 50,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-7',
    name: 'Kavera Small',
    sku: 'SKU-007',
    barcode: '6001234567007',
    categoryId: 'cat-4',
    supplierId: 'sup-3',
    description: 'Small kavera/plastic bag',
    buyingPrice: 50,
    sellingPrice: 100,
    vatPercent: 0,
    minimumStock: 5000,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-8',
    name: 'Kavera Large',
    sku: 'SKU-008',
    barcode: '6001234567008',
    categoryId: 'cat-4',
    supplierId: 'sup-3',
    description: 'Large kavera/plastic bag',
    buyingPrice: 150,
    sellingPrice: 250,
    vatPercent: 0,
    minimumStock: 3000,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-9',
    name: 'Coca-Cola 500ml',
    sku: 'SKU-009',
    barcode: '6001234567009',
    categoryId: 'cat-5',
    supplierId: 'sup-4',
    description: 'Refreshing Coca-Cola',
    buyingPrice: 1500,
    sellingPrice: 2000,
    vatPercent: 18,
    minimumStock: 100,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-10',
    name: 'Rwenzori Water 500ml',
    sku: 'SKU-010',
    barcode: '6001234567010',
    categoryId: 'cat-5',
    supplierId: 'sup-4',
    description: 'Purified drinking water',
    buyingPrice: 500,
    sellingPrice: 1000,
    vatPercent: 0,
    minimumStock: 200,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-11',
    name: 'Masking Tape',
    sku: 'SKU-011',
    barcode: '6001234567011',
    categoryId: 'cat-6',
    supplierId: 'sup-1',
    description: 'Adhesive masking tape',
    buyingPrice: 2000,
    sellingPrice: 3500,
    vatPercent: 0,
    minimumStock: 50,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'prod-12',
    name: 'Brush Set',
    sku: 'SKU-012',
    barcode: '6001234567012',
    categoryId: 'cat-6',
    supplierId: 'sup-4',
    description: 'Painting brush set',
    buyingPrice: 5000,
    sellingPrice: 8000,
    vatPercent: 0,
    minimumStock: 30,
    isActive: true,
    createdAt: '2024-01-15T00:00:00Z',
  },
];

// ============================================
// BRANCH STOCK
// ============================================
export const branchStocks: BranchStock[] = [
  // Masindi Shop Stock
  { id: 'bs-1', productId: 'prod-1', branchId: 'branch-1', quantity: 120, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-2', productId: 'prod-2', branchId: 'branch-1', quantity: 45, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-3', productId: 'prod-3', branchId: 'branch-1', quantity: 30, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-4', productId: 'prod-4', branchId: 'branch-1', quantity: 150, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-5', productId: 'prod-5', branchId: 'branch-1', quantity: 200, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-6', productId: 'prod-6', branchId: 'branch-1', quantity: 25, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-7', productId: 'prod-7', branchId: 'branch-1', quantity: 80, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-8', productId: 'prod-8', branchId: 'branch-1', quantity: 15, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-9', productId: 'prod-9', branchId: 'branch-1', quantity: 60, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-10', productId: 'prod-10', branchId: 'branch-1', quantity: 100, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-11', productId: 'prod-11', branchId: 'branch-1', quantity: 90, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-12', productId: 'prod-12', branchId: 'branch-1', quantity: 0, lastUpdated: '2024-06-15T08:00:00Z' },

  // Iganga Shop Stock
  { id: 'bs-13', productId: 'prod-1', branchId: 'branch-2', quantity: 75, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-14', productId: 'prod-2', branchId: 'branch-2', quantity: 35, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-15', productId: 'prod-3', branchId: 'branch-2', quantity: 40, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-16', productId: 'prod-4', branchId: 'branch-2', quantity: 180, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-17', productId: 'prod-5', branchId: 'branch-2', quantity: 250, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-18', productId: 'prod-6', branchId: 'branch-2', quantity: 45, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-19', productId: 'prod-7', branchId: 'branch-2', quantity: 55, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-20', productId: 'prod-8', branchId: 'branch-2', quantity: 30, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-21', productId: 'prod-9', branchId: 'branch-2', quantity: 8, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-22', productId: 'prod-10', branchId: 'branch-2', quantity: 120, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-23', productId: 'prod-11', branchId: 'branch-2', quantity: 70, lastUpdated: '2024-06-15T08:00:00Z' },
  { id: 'bs-24', productId: 'prod-12', branchId: 'branch-2', quantity: 10, lastUpdated: '2024-06-15T08:00:00Z' },
];

// ============================================
// CUSTOMERS
// ============================================
export const customers: Customer[] = [
  {
    id: 'cust-1',
    name: 'Walk-in Customer',
    phone: 'N/A',
    creditBalance: 0,
    totalPurchases: 0,
    createdAt: '2024-01-01T00:00:00Z',
    isActive: true,
  },
  {
    id: 'cust-2',
    name: 'Grace Namukasa',
    phone: '+256 781 123456',
    email: 'grace@gmail.com',
    address: 'Masindi Town',
    creditBalance: 50000,
    totalPurchases: 250000,
    createdAt: '2024-02-01T00:00:00Z',
    isActive: true,
  },
  {
    id: 'cust-3',
    name: 'Robert Ssemakula',
    phone: '+256 782 234567',
    creditBalance: 0,
    totalPurchases: 180000,
    createdAt: '2024-03-15T00:00:00Z',
    isActive: true,
  },
  {
    id: 'cust-4',
    name: 'Patricia Akello',
    phone: '+256 783 345678',
    address: 'Iganga Main Street',
    creditBalance: 25000,
    totalPurchases: 320000,
    createdAt: '2024-02-10T00:00:00Z',
    isActive: true,
  },
  {
    id: 'cust-5',
    name: 'Michael Ochieng',
    phone: '+256 784 456789',
    creditBalance: 0,
    totalPurchases: 95000,
    createdAt: '2024-04-01T00:00:00Z',
    isActive: true,
  },
];

// ============================================
// SAMPLE SALES
// ============================================
const today = new Date().toISOString().split('T')[0];
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

export const sales: Sale[] = [
  {
    id: 'sale-1',
    invoiceNumber: 'INV-MAS-00001',
    branchId: 'branch-1',
    customerId: 'cust-2',
    userId: 'user-2',
    items: [
      { id: 'si-1', productId: 'prod-1', quantity: 5, unitPrice: 4500, discount: 0, vatAmount: 0, total: 22500 },
      { id: 'si-2', productId: 'prod-4', quantity: 10, unitPrice: 2000, discount: 0, vatAmount: 360, total: 20360 },
    ],
    subtotal: 42500,
    totalDiscount: 0,
    totalVat: 360,
    totalAmount: 42860,
    amountPaid: 42860,
    balance: 0,
    paymentMethod: 'cash',
    profit: 8360,
    createdAt: `${today}T09:15:00Z`,
    isReturned: false,
  },
  {
    id: 'sale-2',
    invoiceNumber: 'INV-IGA-00001',
    branchId: 'branch-2',
    userId: 'user-3',
    items: [
      { id: 'si-3', productId: 'prod-5', quantity: 20, unitPrice: 1000, discount: 0, vatAmount: 0, total: 20000 },
      { id: 'si-4', productId: 'prod-7', quantity: 3, unitPrice: 2500, discount: 250, vatAmount: 0, total: 7250 },
    ],
    subtotal: 27250,
    totalDiscount: 250,
    totalVat: 0,
    totalAmount: 27000,
    amountPaid: 30000,
    balance: 3000,
    paymentMethod: 'cash',
    profit: 5000,
    createdAt: `${today}T10:30:00Z`,
    isReturned: false,
  },
  {
    id: 'sale-3',
    invoiceNumber: 'INV-MAS-00002',
    branchId: 'branch-1',
    customerId: 'cust-3',
    userId: 'user-2',
    items: [
      { id: 'si-5', productId: 'prod-2', quantity: 2, unitPrice: 7500, discount: 500, vatAmount: 0, total: 14500 },
      { id: 'si-6', productId: 'prod-3', quantity: 1, unitPrice: 10000, discount: 0, vatAmount: 0, total: 10000 },
    ],
    subtotal: 24500,
    totalDiscount: 500,
    totalVat: 0,
    totalAmount: 24000,
    amountPaid: 24000,
    balance: 0,
    paymentMethod: 'mobile_money',
    profit: 4500,
    createdAt: `${today}T11:45:00Z`,
    isReturned: false,
  },
  {
    id: 'sale-4',
    invoiceNumber: 'INV-IGA-00002',
    branchId: 'branch-2',
    customerId: 'cust-4',
    userId: 'user-3',
    items: [
      { id: 'si-7', productId: 'prod-6', quantity: 2, unitPrice: 5500, discount: 0, vatAmount: 1980, total: 12980 },
      { id: 'si-8', productId: 'prod-8', quantity: 1, unitPrice: 6500, discount: 0, vatAmount: 1170, total: 7670 },
    ],
    subtotal: 17500,
    totalDiscount: 0,
    totalVat: 3150,
    totalAmount: 20650,
    amountPaid: 20650,
    balance: 0,
    paymentMethod: 'bank',
    profit: 4000,
    createdAt: `${yesterday}T14:20:00Z`,
    isReturned: false,
  },
  {
    id: 'sale-5',
    invoiceNumber: 'INV-MAS-00003',
    branchId: 'branch-1',
    userId: 'user-2',
    items: [
      { id: 'si-9', productId: 'prod-9', quantity: 3, unitPrice: 5500, discount: 0, vatAmount: 0, total: 16500 },
      { id: 'si-10', productId: 'prod-11', quantity: 4, unitPrice: 2000, discount: 200, vatAmount: 0, total: 7800 },
    ],
    subtotal: 24300,
    totalDiscount: 200,
    totalVat: 0,
    totalAmount: 24100,
    amountPaid: 25000,
    balance: 900,
    paymentMethod: 'cash',
    profit: 5100,
    createdAt: `${yesterday}T16:00:00Z`,
    isReturned: false,
  },
];

// ============================================
// STOCK TRANSFERS
// ============================================
export const stockTransfers: StockTransfer[] = [
  {
    id: 'transfer-1',
    fromBranchId: 'branch-1',
    toBranchId: 'branch-2',
    items: [
      { productId: 'prod-4', quantity: 30, receivedQuantity: 30 },
      { productId: 'prod-5', quantity: 50, receivedQuantity: 50 },
    ],
    status: 'completed',
    notes: 'Regular stock replenishment',
    createdBy: 'user-1',
    createdAt: '2024-06-10T10:00:00Z',
    completedAt: '2024-06-10T14:00:00Z',
  },
  {
    id: 'transfer-2',
    fromBranchId: 'branch-2',
    toBranchId: 'branch-1',
    items: [
      { productId: 'prod-8', quantity: 15 },
    ],
    status: 'pending',
    notes: 'Urgent request for toothpaste',
    createdBy: 'user-1',
    createdAt: '2024-06-15T08:30:00Z',
  },
];

// ============================================
// NOTIFICATIONS
// ============================================
export const notifications: Notification[] = [
  {
    id: 'notif-1',
    type: 'low_stock',
    title: 'Low Stock Alert',
    message: 'Toothpaste 100ml is running low at Masindi Shop (15 units remaining)',
    branchId: 'branch-1',
    isRead: false,
    createdAt: '2024-06-15T08:00:00Z',
  },
  {
    id: 'notif-2',
    type: 'out_of_stock',
    title: 'Out of Stock',
    message: 'Milo Sachet is out of stock at Masindi Shop',
    branchId: 'branch-1',
    isRead: false,
    createdAt: '2024-06-15T07:30:00Z',
  },
  {
    id: 'notif-3',
    type: 'low_stock',
    title: 'Low Stock Alert',
    message: 'Maize Flour 2kg is running low at Iganga Shop (8 units remaining)',
    branchId: 'branch-2',
    isRead: true,
    createdAt: '2024-06-14T08:00:00Z',
  },
  {
    id: 'notif-4',
    type: 'transfer_completed',
    title: 'Transfer Completed',
    message: 'Stock transfer from Masindi to Iganga completed successfully',
    isRead: true,
    createdAt: '2024-06-10T14:00:00Z',
  },
  {
    id: 'notif-5',
    type: 'large_sale',
    title: 'Large Sale Alert',
    message: 'Sale of UGX 42,860 recorded at Masindi Shop',
    branchId: 'branch-1',
    isRead: true,
    createdAt: '2024-06-15T09:20:00Z',
  },
];

// ============================================
// AUDIT LOGS
// ============================================
// ============================================
// EXPENSES
// ============================================
export const expenses: Expense[] = [
  {
    id: 'exp-1',
    branchId: 'branch-1',
    category: 'Rent',
    description: 'Monthly shop rent - Masindi',
    amount: 500000,
    date: '2024-06-01',
    recordedBy: 'user-1',
    createdAt: '2024-06-01T09:00:00Z',
  },
  {
    id: 'exp-2',
    branchId: 'branch-1',
    category: 'Utilities',
    description: 'Electricity bill - June',
    amount: 150000,
    date: '2024-06-05',
    recordedBy: 'user-1',
    createdAt: '2024-06-05T10:00:00Z',
  },
  {
    id: 'exp-3',
    branchId: 'branch-1',
    category: 'Salary',
    description: 'Sales rep salary - Sarah',
    amount: 300000,
    date: '2024-06-15',
    recordedBy: 'user-1',
    createdAt: '2024-06-15T09:00:00Z',
  },
  {
    id: 'exp-4',
    branchId: 'branch-2',
    category: 'Rent',
    description: 'Monthly shop rent - Iganga',
    amount: 450000,
    date: '2024-06-01',
    recordedBy: 'user-2',
    createdAt: '2024-06-01T09:00:00Z',
  },
  {
    id: 'exp-5',
    branchId: 'branch-2',
    category: 'Utilities',
    description: 'Electricity bill - June',
    amount: 120000,
    date: '2024-06-05',
    recordedBy: 'user-2',
    createdAt: '2024-06-05T10:00:00Z',
  },
  {
    id: 'exp-6',
    branchId: 'branch-2',
    category: 'Transport',
    description: 'Delivery transport costs',
    amount: 75000,
    date: '2024-06-10',
    recordedBy: 'user-2',
    createdAt: '2024-06-10T14:00:00Z',
  },
];

// ============================================
// CREDIT SALES
// ============================================
export const creditSales: CreditSale[] = [
  {
    id: 'credit-1',
    saleId: 'sale-5',
    customerId: 'cust-2',
    branchId: 'branch-1',
    totalAmount: 24100,
    amountPaid: 15000,
    balance: 9100,
    dueDate: '2024-07-15',
    status: 'partial',
    createdAt: '2024-06-15T16:00:00Z',
    updatedAt: '2024-06-15T16:00:00Z',
  },
  {
    id: 'credit-2',
    saleId: 'sale-4',
    customerId: 'cust-4',
    branchId: 'branch-2',
    totalAmount: 20650,
    amountPaid: 0,
    balance: 20650,
    dueDate: '2024-07-10',
    status: 'pending',
    createdAt: '2024-06-14T14:20:00Z',
    updatedAt: '2024-06-14T14:20:00Z',
  },
];

// ============================================
// ACCOUNT BALANCES
// ============================================
export const accountBalances: AccountBalance[] = [
  {
    id: 'acc-1',
    branchId: 'branch-1',
    openingBalance: 1000000,
    totalSales: 42860,
    totalExpenses: 950000,
    totalReceived: 0,
    currentBalance: 1000000 + 42860 - 950000,
    lastUpdated: '2024-06-15T18:00:00Z',
  },
  {
    id: 'acc-2',
    branchId: 'branch-2',
    openingBalance: 800000,
    totalSales: 27000,
    totalExpenses: 645000,
    totalReceived: 0,
    currentBalance: 800000 + 27000 - 645000,
    lastUpdated: '2024-06-15T18:00:00Z',
  },
];

// ============================================
// CAPITAL
// ============================================
export const capitals: Capital[] = [
  {
    id: 'cap-1',
    branchId: 'branch-1',
    initialCapital: 5000000,
    additionalCapital: 1000000,
    totalCapital: 6000000,
    stockValue: 1200000,
    cashInHand: 92860,
    lastUpdated: '2024-06-15T18:00:00Z',
  },
  {
    id: 'cap-2',
    branchId: 'branch-2',
    initialCapital: 4500000,
    additionalCapital: 500000,
    totalCapital: 5000000,
    stockValue: 980000,
    cashInHand: 27000,
    lastUpdated: '2024-06-15T18:00:00Z',
  },
];

// ============================================
// STOCK REQUESTS
// ============================================
export const stockRequests: StockRequest[] = [
  {
    id: 'sr-1',
    requestNumber: 'REQ-00001',
    branchId: 'branch-1',
    requestedBy: 'user-3',
    items: [
      { productId: 'prod-1', requestedQuantity: 50, unitCost: 3500, totalCost: 175000 },
      { productId: 'prod-4', requestedQuantity: 100, unitCost: 1500, totalCost: 150000 },
    ],
    totalCost: 325000,
    status: 'approved',
    notes: 'Weekly restocking request',
    approvedBy: 'user-1',
    approvedAt: '2024-06-14T10:00:00Z',
    createdAt: '2024-06-14T09:00:00Z',
    updatedAt: '2024-06-14T10:00:00Z',
  },
  {
    id: 'sr-2',
    requestNumber: 'REQ-00002',
    branchId: 'branch-2',
    requestedBy: 'user-4',
    items: [
      { productId: 'prod-5', requestedQuantity: 200, unitCost: 500, totalCost: 100000 },
      { productId: 'prod-12', requestedQuantity: 50, unitCost: 1000, totalCost: 50000 },
    ],
    totalCost: 150000,
    status: 'pending',
    notes: 'Urgent - running low on drinks',
    createdAt: '2024-06-15T08:30:00Z',
    updatedAt: '2024-06-15T08:30:00Z',
  },
  {
    id: 'sr-3',
    requestNumber: 'REQ-00003',
    branchId: 'branch-1',
    requestedBy: 'user-3',
    items: [
      { productId: 'prod-8', requestedQuantity: 30, unitCost: 5000, totalCost: 150000 },
    ],
    totalCost: 150000,
    status: 'pending',
    notes: 'Toiletries restocking',
    createdAt: '2024-06-15T11:00:00Z',
    updatedAt: '2024-06-15T11:00:00Z',
  },
];

// ============================================
// STOCK ADDITIONS LOG
// ============================================
export const stockAdditions: StockAddition[] = [
  {
    id: 'sa-1',
    requestId: 'sr-1',
    branchId: 'branch-1',
    addedBy: 'user-1',
    items: [
      { productId: 'prod-1', quantity: 50, unitCost: 3500 },
      { productId: 'prod-4', quantity: 100, unitCost: 1500 },
    ],
    totalCost: 325000,
    addedAt: '2024-06-14T14:00:00Z',
  },
];

// ============================================
// CASH CREDITS (cash taken out of the till)
// ============================================
export const cashCredits: CashCredit[] = [
  {
    id: 'cc-1',
    reference: 'CC-00001',
    branchId: 'branch-1',
    recipientName: 'Sarah Auma',
    recipientUserId: 'user-3',
    type: 'staff_advance',
    reason: 'Salary advance requested mid-month',
    amount: 100000,
    amountRepaid: 40000,
    balance: 60000,
    status: 'partial',
    date: '2024-06-10',
    dueDate: '2024-07-05',
    repayments: [
      {
        id: 'ccr-1',
        amount: 40000,
        date: '2024-06-20',
        note: 'Part payment deducted from salary',
        recordedBy: 'user-1',
      },
    ],
    recordedBy: 'user-1',
    createdAt: '2024-06-10T09:00:00Z',
    updatedAt: '2024-06-20T09:00:00Z',
  },
  {
    id: 'cc-2',
    reference: 'CC-00002',
    branchId: 'branch-2',
    recipientName: 'Jerry (Proprietor)',
    recipientUserId: 'user-1',
    type: 'owner_drawing',
    reason: 'Owner cash withdrawal from till',
    amount: 250000,
    amountRepaid: 0,
    balance: 250000,
    status: 'outstanding',
    date: '2024-06-12',
    repayments: [],
    recordedBy: 'user-1',
    createdAt: '2024-06-12T15:30:00Z',
    updatedAt: '2024-06-12T15:30:00Z',
  },
  {
    id: 'cc-3',
    reference: 'CC-00003',
    branchId: 'branch-1',
    recipientName: 'Transport - Boda delivery',
    type: 'petty_cash',
    reason: 'Petty cash float for deliveries',
    amount: 30000,
    amountRepaid: 30000,
    balance: 0,
    status: 'settled',
    date: '2024-06-05',
    repayments: [
      {
        id: 'ccr-2',
        amount: 30000,
        date: '2024-06-08',
        note: 'Returned unused float',
        recordedBy: 'user-2',
      },
    ],
    recordedBy: 'user-2',
    createdAt: '2024-06-05T08:00:00Z',
    updatedAt: '2024-06-08T17:00:00Z',
  },
];

// ============================================
// QUICK SALE BUTTONS
// ============================================
export const quickSaleButtons: QuickSaleButton[] = [
  {
    id: 'qb-1',
    label: 'Coke 500ml',
    items: [{ productId: 'prod-9', quantity: 1 }],
    color: 'red',
    branchScope: 'all',
    isActive: true,
    createdBy: 'user-1',
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'qb-2',
    label: 'Water 500ml',
    items: [{ productId: 'prod-10', quantity: 1 }],
    color: 'blue',
    branchScope: 'all',
    isActive: true,
    createdBy: 'user-1',
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'qb-3',
    label: 'Bleach 5L',
    items: [{ productId: 'prod-1', quantity: 1 }],
    color: 'emerald',
    branchScope: 'all',
    isActive: true,
    createdBy: 'user-1',
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'qb-4',
    label: 'Drink Combo',
    items: [
      { productId: 'prod-9', quantity: 2 },
      { productId: 'prod-10', quantity: 2 },
    ],
    color: 'orange',
    branchScope: 'all',
    isActive: true,
    createdBy: 'user-1',
    createdAt: '2024-06-01T00:00:00Z',
  },
  {
    id: 'qb-5',
    label: 'Kavera Bundle x50',
    items: [{ productId: 'prod-7', quantity: 50 }],
    color: 'purple',
    branchScope: 'all',
    isActive: true,
    createdBy: 'user-2',
    createdAt: '2024-06-02T00:00:00Z',
  },
];

// ============================================
// AUDIT LOGS
// ============================================
export const auditLogs: AuditLog[] = [
  {
    id: 'log-1',
    action: 'login',
    module: 'auth',
    description: 'Administrator logged in successfully',
    userId: 'user-1',
    createdAt: '2024-06-15T07:00:00Z',
  },
  {
    id: 'log-2',
    action: 'login',
    module: 'auth',
    description: 'Sarah Auma logged in to Masindi Shop',
    userId: 'user-2',
    branchId: 'branch-1',
    createdAt: '2024-06-15T07:30:00Z',
  },
  {
    id: 'log-3',
    action: 'login',
    module: 'auth',
    description: 'Peter Kizza logged in to Iganga Shop',
    userId: 'user-3',
    branchId: 'branch-2',
    createdAt: '2024-06-15T07:45:00Z',
  },
  {
    id: 'log-4',
    action: 'sale_created',
    module: 'sales',
    description: 'Sale INV-MAS-00001 created for UGX 42,860',
    userId: 'user-2',
    branchId: 'branch-1',
    createdAt: '2024-06-15T09:15:00Z',
    metadata: { saleId: 'sale-1', amount: 42860 },
  },
  {
    id: 'log-5',
    action: 'stock_transferred',
    module: 'inventory',
    description: 'Stock transfer from Masindi to Iganga initiated',
    userId: 'user-1',
    createdAt: '2024-06-15T08:30:00Z',
    metadata: { transferId: 'transfer-2' },
  },
  {
    id: 'log-6',
    action: 'product_updated',
    module: 'products',
    description: 'Product "White Sugar 1kg" price updated',
    userId: 'user-1',
    createdAt: '2024-06-14T15:00:00Z',
    metadata: { productId: 'prod-1', field: 'sellingPrice', oldValue: 4000, newValue: 4500 },
  },
  {
    id: 'log-7',
    action: 'report_generated',
    module: 'reports',
    description: 'Daily sales report generated',
    userId: 'user-1',
    createdAt: '2024-06-14T18:00:00Z',
    metadata: { reportType: 'daily_sales' },
  },
];

// ============================================
// HELPER FUNCTIONS
// ============================================
export function generateInvoiceNumber(branchId: string): string {
  const prefix = branchId === 'branch-1' ? 'MAS' : 'IGA';
  const timestamp = Date.now().toString().slice(-5);
  return `INV-${prefix}-${timestamp}`;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-UG', {
    style: 'currency',
    currency: 'UGX',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
