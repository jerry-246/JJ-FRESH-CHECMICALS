import React, { useState, useRef } from 'react';
import {
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Smartphone,
  Building2,
  Banknote,
  X,
  Printer,
  Check,
  QrCode,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { formatCurrency, formatQuantity, generateInvoiceNumber, snapQty } from '../../data/seedData';
import { reportError } from '../../utils/errorBus';
import { Product, PaymentMethod, QuickSaleButton } from '../../types';
import { printReceipt } from '../../utils/printReceipt';
import { QuantityInput } from './QuantityInput';

interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
  unitPrice: number;
}

export const PointOfSale: React.FC = () => {
  const {
    products,
    categories,
    branchStocks,
    branches,
    currentUser,
    customers,
    createSale,
    addAuditLog,
    addCreditSale,
    quickSaleButtons,
    settings,
  } = useStore();

  const isAdmin = currentUser?.role === 'admin';
  const userBranchId = currentUser?.branchId;

  // For admins, let them select which branch to sell from
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    userBranchId || branches[0]?.id || 'branch-1'
  );

  // The active branch for this sale session - always a string
  const activeBranchId: string = isAdmin ? selectedBranchId : (userBranchId || 'branch-1');

  // Per-branch pricing: the active branch's own selling price wins, otherwise the product default.
  const branchStockFor = (productId: string) =>
    branchStocks.find((bs) => bs.productId === productId && bs.branchId === activeBranchId);
  const priceFor = (product: Product) => branchStockFor(product.id)?.sellingPrice ?? product.sellingPrice;
  const costFor = (product: Product) => branchStockFor(product.id)?.buyingPrice ?? product.buyingPrice;

  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; message: string } | null>(null);
  const [showChangeOnReceipt, setShowChangeOnReceipt] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Quick sale buttons visible at the active branch
  const visibleQuickButtons = quickSaleButtons.filter(
    (qb) => qb.isActive && (qb.branchScope === 'all' || qb.branchScope === activeBranchId)
  );

  const QUICK_COLORS: Record<string, string> = {
    emerald: 'bg-emerald-500 hover:bg-emerald-600 active:scale-95',
    blue: 'bg-blue-500 hover:bg-blue-600 active:scale-95',
    orange: 'bg-orange-500 hover:bg-orange-600 active:scale-95',
    purple: 'bg-purple-500 hover:bg-purple-600 active:scale-95',
    red: 'bg-red-500 hover:bg-red-600 active:scale-95',
    cyan: 'bg-cyan-500 hover:bg-cyan-600 active:scale-95',
  };

  // Print the receipt for the sale currently shown in the receipt modal
  const handlePrintLastSale = () => {
    if (!lastSale) return;
    const branch = branches.find((b) => b.id === lastSale.branchId);
    const customer = lastSale.customerId
      ? customers.find((c) => c.id === lastSale.customerId)
      : undefined;

    printReceipt({
      businessName: settings.businessName,
      businessAddress: settings.businessAddress,
      businessPhone: settings.businessPhone,
      logoUrl: settings.logoUrl,
      branchName: branch?.name,
      invoiceNumber: lastSale.invoiceNumber,
      dateTime: new Date(lastSale.createdAt).toLocaleString(),
      cashierName: currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : undefined,
      customerName: customer?.name || 'Walk-in Customer',
      customerPhone: customer?.phone && customer.phone !== 'N/A' ? customer.phone : undefined,
      paymentMethod: lastSale.paymentMethod,
      items: lastSale.items.map((item: any) => {
        const product = products.find((p) => p.id === item.productId);
        return {
          name: product?.name || 'Unknown item',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
        };
      }),
      subtotal: lastSale.subtotal,
      discount: lastSale.totalDiscount,
      vat: lastSale.totalVat,
      total: lastSale.totalAmount,
      amountPaid: lastSale.amountPaid,
      balance: lastSale.balance,
      footer: settings.receiptFooter,
      isRefunded: !!lastSale.isReturned,
      showChange: showChangeOnReceipt,
    });
  };

  const handleQuickSale = (qb: QuickSaleButton) => {
    const items = qb.items
      .map((i) => {
        const product = products.find((p) => p.id === i.productId);
        if (!product || !product.isActive) return null;
        return { product, qty: i.quantity, stock: getStock(i.productId) };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (items.length === 0) {
      setToast({ ok: false, message: `Products in "${qb.label}" are unavailable.` });
      window.setTimeout(() => setToast(null), 3500);
      return;
    }

    const unmet = items.find((i) => i.stock <= 0);
    if (unmet) {
      setToast({ ok: false, message: `${unmet.product.name} is out of stock.` });
      window.setTimeout(() => setToast(null), 3500);
      return;
    }

    setCart((prev) => {
      const next = [...prev];
      for (const i of items) {
        const line: CartItem = {
          product: i.product,
          quantity: i.qty,
          discount: 0,
          unitPrice: priceFor(i.product),
        };
        const existing = next.find((item) => item.product.id === i.product.id);
        if (existing) {
          existing.quantity = parseFloat(Math.min(existing.quantity + line.quantity, i.stock).toFixed(4));
        } else {
          next.push(line);
        }
      }
      return next;
    });

    setToast({ ok: true, message: `${qb.label} added to cart. Add more items, then pay.` });
    window.setTimeout(() => setToast(null), 3500);
  };

  const getStock = (productId: string) => {
    const stock = branchStocks.find(
      (bs) => bs.productId === productId && bs.branchId === activeBranchId
    );
    return stock?.quantity || 0;
  };

  const getStockBadge = (product: Product) => {
    const stock = getStock(product.id);
    if (stock <= 0) {
      return { label: 'Out of stock', cls: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' };
    }
    if (stock <= product.minimumStock) {
      return { label: `Low: ${stock}`, cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' };
    }
    return { label: `${stock} in stock`, cls: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
  };

  const visibleCategories = categories.filter((cat) => cat.isActive);
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name || '';

  const filteredProducts = products.filter((product) => {
    if (!product.isActive) return false;
    if (activeCategory && product.categoryId !== activeCategory) return false;
    const stock = getStock(product.id);
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm);
    return matchesSearch && stock > 0;
  });

  // UGX is a zero-decimal currency — round every money value to whole shillings.
  // This also kills floating-point dust (e.g. 14160.00000002) that was keeping
  // the "Complete Sale" button disabled when the user typed the exact amount.
  const cartSubtotal = Math.round(
    cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  );

  const cartDiscount = Math.round(cart.reduce((sum, item) => sum + item.discount, 0));

  const cartVat = Math.round(
    cart.reduce((sum, item) => {
      const itemTotal = item.unitPrice * item.quantity - item.discount;
      return sum + (itemTotal * item.product.vatPercent) / 100;
    }, 0)
  );

  const cartTotal = cartSubtotal - cartDiscount + cartVat;

  const addToCart = (product: Product) => {
    const stock = getStock(product.id);
    const existingItem = cart.find((item) => item.product.id === product.id);

    if (existingItem) {
      if (existingItem.quantity < stock) {
        setCart(
          cart.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        );
      }
    } else {
      setCart([...cart, { product, quantity: 1, discount: 0, unitPrice: priceFor(product) }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const stock = getStock(productId);
    setCart(
      cart
        .map((item) => {
          if (item.product.id === productId) {
            const newQuantity = parseFloat((item.quantity + delta).toFixed(4));
            if (newQuantity <= 0) return null;
            if (newQuantity > stock) return item;
            return { ...item, quantity: newQuantity };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const setQuantityDirectly = (productId: string, value: string) => {
    const stock = getStock(productId);
    // Allow empty input while typing - don't update if not a valid number yet
    if (value === '' || value === '.') return;
    const additional = parseFloat(value);
    if (isNaN(additional) || additional <= 0) return;
    setCart(
      cart.map((item) =>
        item.product.id === productId
          ? {
              ...item,
              quantity: parseFloat(
                Math.min(item.quantity + additional, stock).toFixed(4)
              ),
            }
          : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  const handleBarcodeScan = (barcode: string) => {
    const product = products.find((p) => p.barcode === barcode);
    if (product && product.isActive) {
      addToCart(product);
      setBarcodeInput('');
    }
  };

  const handlePayment = () => {
    setCheckoutError('');

    if (cart.length === 0) {
      setCheckoutError('Your cart is empty. Add products before checking out.');
      return;
    }

    // Guard against bad amount input (NaN from cleared field etc.)
    const paid = Number.isFinite(amountPaid) ? Math.max(0, Math.round(amountPaid)) : 0;

    // Non-credit payments must cover the full total
    if (paymentMethod !== 'credit' && paid < cartTotal) {
      setCheckoutError(
        `Amount paid (${formatCurrency(paid)}) is less than the total (${formatCurrency(cartTotal)}). Enter the full amount or choose Credit.`
      );
      return;
    }

    // Credit sales require a customer so the debt can be tracked
    if (paymentMethod === 'credit' && paid < cartTotal && !selectedCustomer) {
      setCheckoutError('Credit sales require a customer. Select a customer above, or add one from the Customers page.');
      return;
    }

    // Validate stock availability at checkout (prevents overselling)
    for (const item of cart) {
      const available = getStock(item.product.id);
      if (item.quantity > available) {
        setCheckoutError(
          `Not enough stock for ${item.product.name}. Requested ${item.quantity}, only ${available} available at this branch.`
        );
        return;
      }
    }

    setIsProcessing(true);

    try {
      const saleId = `sale-${Date.now()}`;
      const sale = {
        id: saleId,
        invoiceNumber: generateInvoiceNumber(activeBranchId),
        branchId: activeBranchId,
        customerId: selectedCustomer || undefined,
        userId: currentUser?.id || '',
        items: cart.map((item) => {
          const itemTotal = item.unitPrice * item.quantity - item.discount;
          const vatAmount = (itemTotal * item.product.vatPercent) / 100;
          return {
            id: `si-${Date.now()}-${item.product.id}`,
            productId: item.product.id,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            vatAmount: Math.round(vatAmount),
            total: Math.round(itemTotal + vatAmount),
          };
        }),
        subtotal: cartSubtotal,
        totalDiscount: cartDiscount,
        totalVat: cartVat,
        totalAmount: cartTotal,
        amountPaid: paid,
        // For credit sales, balance is negative (amount owed)
        balance: paid - cartTotal,
        paymentMethod,
        profit: Math.round(
          cart.reduce((sum, item) => {
            return (
              sum +
              (item.unitPrice - costFor(item.product)) * item.quantity -
              item.discount
            );
          }, 0)
        ),
        createdAt: new Date().toISOString(),
        isReturned: false,
      };

      createSale(sale);

      // If this is a credit sale with an outstanding balance, create a credit record
      if (paymentMethod === 'credit' && paid < cartTotal && selectedCustomer) {
        const outstandingBalance = cartTotal - paid;
        addCreditSale({
          id: `credit-${Date.now()}`,
          saleId: saleId,
          customerId: selectedCustomer,
          branchId: activeBranchId,
          totalAmount: cartTotal,
          amountPaid: paid,
          balance: outstandingBalance,
          status: (paid > 0 ? 'partial' : 'pending') as 'pending' | 'partial' | 'paid',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }

      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'sale_created',
        module: 'sales',
        description: `Sale ${sale.invoiceNumber} created for ${formatCurrency(sale.totalAmount)}${paymentMethod === 'credit' && paid < cartTotal ? ` (CREDIT - Outstanding: ${formatCurrency(cartTotal - paid)})` : ''}`,
        userId: currentUser?.id || '',
        branchId: activeBranchId,
        createdAt: new Date().toISOString(),
        metadata: { saleId: sale.id, amount: sale.totalAmount },
      });

      setLastSale(sale);
      setShowPaymentModal(false);
      setShowReceiptModal(true);
      setCart([]);
      setAmountPaid(0);
      setSelectedCustomer('');
      setPaymentMethod('cash');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Checkout failed unexpectedly. Please try again.');
      reportError(err, 'Checkout');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCustomAmount = (value: string) => {
    const cleaned = value.replace(/[^0-9.]/g, '');
    if (cleaned === '') { setAmountPaid(0); return; }
    const num = Number(cleaned);
    setAmountPaid(Number.isFinite(num) ? num : 0);
  };

  const handleQuickAmount = (amount: number) => {
    setAmountPaid(amount);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-180px)]">
      {/* Products Section */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Toolbar: search + barcode + branch + category chips */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-3 shadow-sm border border-slate-200 dark:border-slate-700 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-40 relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="w-44 min-w-0 relative">
              <QrCode
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Scan barcode..."
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && barcodeInput) {
                    handleBarcodeScan(barcodeInput);
                  }
                }}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            {isAdmin && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                Branch
                <select
                  value={selectedBranchId}
                  onChange={(e) => {
                    setSelectedBranchId(e.target.value);
                    setCart([]); // Clear cart when switching branches
                  }}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm font-medium"
                >
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {visibleCategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-2 mt-1 -mb-1">
              {['', ...visibleCategories.map((cat) => cat.id)].map((catId) => {
                const cat = catId ? categories.find((x) => x.id === catId) : null;
                const active = catId === activeCategory;
                return (
                  <button
                    key={catId || 'all'}
                    onClick={() => setActiveCategory(catId)}
                    className={`shrink-0 px-3 py-1 rounded-full text-[13px] font-semibold border transition-colors ${
                      active
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                    }`}
                  >
                    {cat ? cat.name : 'All Products'}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Sale Buttons — one tap adds the pack to the cart, then the cashier pays */}
        {visibleQuickButtons.length > 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-xl px-3 py-2 shadow-sm border border-slate-200 dark:border-slate-700 mb-3 flex items-center gap-2 overflow-x-auto">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 shrink-0 pr-1">
              <Zap size={13} className="text-amber-500" />
              Quick Add
              {isAdmin && (
                <span className="text-[10px] font-medium normal-case tracking-normal text-slate-400">
                  manage in buttons screen
                </span>
              )}
            </p>
            <div className="flex gap-2 shrink-0">
              {visibleQuickButtons.map((qb) => (
                <button
                  key={qb.id}
                  onClick={() => handleQuickSale(qb)}
                  className={`${QUICK_COLORS[qb.color] || QUICK_COLORS.emerald} text-white rounded-lg px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap shadow-sm transition-all flex items-center gap-1.5`}
                  title={`Add to cart: ${qb.items.map((i) => `${products.find((p) => p.id === i.productId)?.name || ''} × ${formatQuantity(i.quantity)}`).join(', ')}`}
                >
                  <Zap size={13} />
                  {qb.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-800 rounded-xl p-3 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-3 px-1">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'} available
              </p>
            </div>
            {activeCategory && (
              <button
                onClick={() => setActiveCategory('')}
                className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Clear category filter
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
            {filteredProducts.map((product) => {
              const badge = getStockBadge(product);
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="group flex flex-col p-2 bg-white dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl hover:border-emerald-500 hover:shadow-md active:scale-[0.98] transition-all text-left"
                >
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-600 flex items-center justify-center mb-2">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-emerald-500 transition-colors">
                        <ShoppingCart size={30} />
                        <span className="text-[10px] mt-1">{categoryName(product.categoryId) || 'Product'}</span>
                      </div>
                    )}
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-white text-sm leading-tight line-clamp-2 mb-1 min-h-[2.5rem]">
                    {product.name}
                  </p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-extrabold text-lg leading-none">
                    {formatCurrency(priceFor(product))}
                  </p>
                  <div className="flex items-center justify-between mt-2 gap-1">
                    <span className="text-[11px] text-slate-400 truncate">{categoryName(product.categoryId) || 'General'}</span>
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {filteredProducts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <ShoppingCart size={48} className="mb-4 opacity-50" />
              <p>No products found</p>
              {searchTerm && <p className="text-sm">Try a different search or category</p>}
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <div className="lg:w-96 lg:shrink-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 dark:text-white">
              Current Order
            </h3>
            <span className="text-sm text-slate-500">
              {cart.length} items
            </span>
          </div>
          <div className="mt-3">
            <label className="block text-xs text-slate-500 mb-1">
              Customer (optional)
            </label>
            <select
              value={selectedCustomer}
              onChange={(e) => setSelectedCustomer(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
            >
              <option value="">Walk-in Customer</option>
              {customers
                .filter((c) => c.isActive)
                .map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <ShoppingCart size={48} className="mb-4 opacity-50" />
              <p>Cart is empty</p>
              <p className="text-sm">Click products to add them</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id}
                className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 dark:text-white truncate">
                      {item.product.name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {formatCurrency(item.unitPrice)} each
                    </p>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-1 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      className="w-8 h-8 flex items-center justify-center bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500"
                      title="Decrease by 1"
                    >
                      <Minus size={14} />
                    </button>
                    <QuantityInput
                      value={snapQty(item.quantity)}
                      onChange={(val) => setQuantityDirectly(item.product.id, val.toString())}
                      min={0.0001}
                      max={getStock(item.product.id)}
                      step={0.0001}
                      className="w-24 text-center font-medium bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded px-2 py-0.5 text-sm focus:ring-1 focus:ring-emerald-500 outline-none"
                    />
                    <button
                      onClick={() => updateQuantity(item.product.id, 1)}
                      className="w-8 h-8 flex items-center justify-center bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500"
                      title="Increase by 1"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-white">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cart Summary */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span className="text-slate-800 dark:text-white">
                {formatCurrency(cartSubtotal)}
              </span>
            </div>
            {cartDiscount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Discount</span>
                <span className="text-red-500">
                  -{formatCurrency(cartDiscount)}
                </span>
              </div>
            )}
            {cartVat > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">VAT (18%)</span>
                <span className="text-slate-800 dark:text-white">
                  {formatCurrency(cartVat)}
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-lg pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="text-slate-800 dark:text-white">Total</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatCurrency(cartTotal)}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              if (cart.length > 0) {
                setCheckoutError('');
                setPaymentMethod('cash');
                setAmountPaid(cartTotal);
                setShowPaymentModal(true);
              }
            }}
            disabled={cart.length === 0}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <CreditCard size={20} />
            Pay Now
          </button>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md max-h-[92vh] overflow-y-auto my-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                  Payment
                </h3>
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setCheckoutError('');
                  }}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {/* Checkout Error Banner */}
              {checkoutError && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2 text-red-600 dark:text-red-400">
                  <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
                  <span className="text-sm">{checkoutError}</span>
                </div>
              )}

              {/* Total Display */}
              <div className="text-center mb-6">
                <p className="text-slate-500 mb-1">Amount Due</p>
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(cartTotal)}
                </p>
              </div>

              {/* Payment Methods */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  { id: 'cash', label: 'Cash', icon: <Banknote size={20} /> },
                  { id: 'mobile_money', label: 'Mobile Money', icon: <Smartphone size={20} /> },
                  { id: 'bank', label: 'Bank', icon: <Building2 size={20} /> },
                  { id: 'credit', label: 'Credit', icon: <CreditCard size={20} /> },
                ].map((method) => (
                  <button
                    key={method.id}
                    onClick={() => {
                      setPaymentMethod(method.id as PaymentMethod);
                      // For credit sales, reset amount paid to 0 by default
                      if (method.id === 'credit') {
                        setAmountPaid(0);
                      } else {
                        setAmountPaid(cartTotal);
                      }
                    }}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      paymentMethod === method.id
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                        : 'border-slate-200 dark:border-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={
                        paymentMethod === method.id
                          ? 'text-emerald-500'
                          : 'text-slate-400'
                      }
                    >
                      {method.icon}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        paymentMethod === method.id
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {method.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Amount Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Amount Paid
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amountPaid === 0 ? '' : String(amountPaid)}
                  onChange={(e) => handleCustomAmount(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-2xl font-bold text-center focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                  placeholder="0"
                />
              </div>

              {/* Quick Amount Buttons */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[10000, 20000, 50000, 100000].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => handleQuickAmount(amount)}
                    className="py-2 text-sm font-medium bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
                  >
                    {(amount / 1000).toFixed(0)}K
                  </button>
                ))}
              </div>

              {/* Exact Amount Button */}
              <button
                onClick={() => handleQuickAmount(cartTotal)}
                className="w-full py-2 mb-4 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg text-sm font-medium transition-colors"
              >
                Exact Amount
              </button>

              {/* Balance Display */}
              {(() => {
                const paid = Number.isFinite(amountPaid) ? amountPaid : 0;
                if (paid <= 0) return null;
                const settled = paid >= cartTotal;
                return (
                  <div
                    className={`p-4 rounded-xl text-center mb-4 ${
                      settled
                        ? 'bg-emerald-50 dark:bg-emerald-900/20'
                        : 'bg-red-50 dark:bg-red-900/20'
                    }`}
                  >
                    <p className={`text-sm ${settled ? 'text-emerald-600' : 'text-red-600'}`}>
                      {settled ? 'Change' : 'Remaining'}
                    </p>
                    <p
                      className={`text-2xl font-bold ${
                        settled
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {formatCurrency(Math.abs(paid - cartTotal))}
                    </p>
                  </div>
                );
              })()}

              {/* For credit sales, show different label */}
              {paymentMethod === 'credit' && amountPaid < cartTotal && (
                <div className="mb-3 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <p className="text-sm text-orange-700 dark:text-orange-400 flex items-start gap-2">
                    <CreditCard size={16} className="mt-0.5 flex-shrink-0" />
                    <span><strong>Credit Sale:</strong> Outstanding balance of{' '}
                    <strong>{formatCurrency(cartTotal - amountPaid)}</strong> will be added to customer's credit account.</span>
                  </p>
                </div>
              )}

              <button
                onClick={handlePayment}
                disabled={cart.length === 0 || isProcessing}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Processing…
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    {paymentMethod === 'credit' && amountPaid < cartTotal
                      ? 'Complete Credit Sale'
                      : 'Complete Sale'}
                  </>
                )}
              </button>
              {/* Helper hint when amount is insufficient for non-credit payment */}
              {paymentMethod !== 'credit' && Math.round(amountPaid || 0) < cartTotal && (
                <p className="mt-2 text-center text-xs text-red-500">
                  Enter at least {formatCurrency(cartTotal)} or switch to Credit.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && lastSale && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-sm max-h-[92vh] overflow-y-auto my-auto">
            {/* Receipt Content */}
            <div className="p-6" id="receipt">
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold">{settings.businessName || 'JJ Fresh Chemicals'}</h2>
                {settings.businessAddress && (
                  <p className="text-xs text-slate-500">{settings.businessAddress}</p>
                )}
                {settings.businessPhone && (
                  <p className="text-xs text-slate-500">{settings.businessPhone}</p>
                )}
              </div>

              <div className="border-t border-dashed border-slate-300 my-4" />

              <div className="text-sm space-y-1 mb-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice:</span>
                  <span className="font-medium">{lastSale.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Branch:</span>
                  <span className="font-medium">
                    {branches.find((b) => b.id === lastSale.branchId)?.name || 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date:</span>
                  <span>
                    {new Date(lastSale.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Time:</span>
                  <span>
                    {new Date(lastSale.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cashier:</span>
                  <span>
                    {currentUser?.firstName} {currentUser?.lastName}
                  </span>
                </div>
                {/* Customer Name */}
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-medium">
                    {lastSale.customerId
                      ? customers.find((c) => c.id === lastSale.customerId)?.name || 'Walk-in Customer'
                      : 'Walk-in Customer'}
                  </span>
                </div>
                {/* Customer Phone (if available) */}
                {lastSale.customerId && (() => {
                  const customer = customers.find((c) => c.id === lastSale.customerId);
                  return customer?.phone && customer.phone !== 'N/A' ? (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Phone:</span>
                      <span>{customer.phone}</span>
                    </div>
                  ) : null;
                })()}
                {/* Payment Method */}
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment:</span>
                  <span className="font-medium uppercase">
                    {lastSale.paymentMethod.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 my-4" />

              <div className="text-sm space-y-2 mb-4">
                {lastSale.items.map((item: any, index: number) => {
                  const product = products.find(
                    (p) => p.id === item.productId
                  );
                  return (
                    <div key={index}>
                      <div className="flex justify-between">
                        <span className="font-medium">{product?.name || 'Item'}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>
                          {formatQuantity(item.quantity)} x {formatCurrency(item.unitPrice)}
                        </span>
                        <span>{formatCurrency(item.total)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-dashed border-slate-300 my-4" />

              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal:</span>
                  <span>{formatCurrency(lastSale.subtotal)}</span>
                </div>
                {lastSale.totalDiscount > 0 && (
                  <div className="flex justify-between text-red-500">
                    <span>Discount:</span>
                    <span>-{formatCurrency(lastSale.totalDiscount)}</span>
                  </div>
                )}
                {lastSale.totalVat > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">VAT:</span>
                    <span>{formatCurrency(lastSale.totalVat)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg pt-2 border-t border-slate-300">
                  <span>Total:</span>
                  <span>{formatCurrency(lastSale.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount received:</span>
                  <span>{formatCurrency(lastSale.amountPaid)}</span>
                </div>
                {/* Show Change for cash sales (positive balance) */}
                {lastSale.balance > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Change to give customer:</span>
                    <span>{formatCurrency(lastSale.balance)}</span>
                  </div>
                )}
                {/* Show Outstanding Balance for credit sales (negative balance) */}
                {lastSale.balance < 0 && (
                  <div className="mt-3 p-2 bg-orange-50 border-2 border-orange-300 rounded">
                    <div className="flex justify-between text-orange-700 font-bold">
                      <span>BALANCE OWED:</span>
                      <span>{formatCurrency(Math.abs(lastSale.balance))}</span>
                    </div>
                    <p className="text-xs text-orange-600 mt-1 text-center">
                      *** CREDIT SALE - Payment Pending ***
                    </p>
                  </div>
                )}
              </div>

              <div className="text-center mt-6 text-xs text-slate-500">
                <p>Thank you for shopping with us!</p>
                <p>Visit us again</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-4 border-t border-slate-200 flex flex-col gap-3">
              {lastSale.balance > 0 && (
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={showChangeOnReceipt}
                    onChange={(e) => setShowChangeOnReceipt(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-500 focus:ring-emerald-500"
                  />
                  Show change to give customer on receipt
                </label>
              )}
              <div className="flex gap-3">
              <button
                onClick={() => handlePrintLastSale()}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors"
              >
                <Printer size={16} />
                Print
              </button>
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setLastSale(null);
                }}
                className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors"
              >
                <Check size={16} />
                Done
              </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast feedback for quick sales */}
      {toast && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[60] px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white max-w-[90vw] text-center transition-all ${
            toast.ok ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.ok ? <Check size={18} className="inline-block mr-1 -mt-0.5" /> : <AlertTriangle size={18} className="inline-block mr-1 -mt-0.5" />}
          {toast.message}
        </div>
      )}

      {/* Mobile sticky checkout bar — always visible on phones when cart has items */}
      {cart.length > 0 && !showPaymentModal && !showReceiptModal && (
        <div className="lg:hidden fixed bottom-[60px] left-0 right-0 z-30 px-3 pb-1">
          <button
            onClick={() => {
              setCheckoutError('');
              setPaymentMethod('cash');
              setAmountPaid(cartTotal);
              setShowPaymentModal(true);
            }}
            className="w-full flex items-center justify-between gap-3 px-5 py-3.5 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.99] text-white rounded-2xl shadow-xl shadow-emerald-500/30 transition-all"
          >
            <span className="flex items-center gap-2 font-semibold">
              <ShoppingCart size={20} />
              Checkout
              <span className="bg-white/20 rounded-full px-2 py-0.5 text-xs">
                {cart.length} item{cart.length !== 1 ? 's' : ''}
              </span>
            </span>
            <span className="font-bold text-lg">{formatCurrency(cartTotal)}</span>
          </button>
        </div>
      )}
    </div>
  );
};
