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
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { formatCurrency, generateInvoiceNumber } from '../../data/seedData';
import { Product, PaymentMethod } from '../../types';
import { QuantityInput } from './QuantityInput';
import { printReceipt } from '../../utils/printReceipt';

interface CartItem {
  product: Product;
  quantity: number;
  discount: number;
}

export const PointOfSale: React.FC = () => {
  const {
    products,
    branchStocks,
    branches,
    currentUser,
    customers,
    createSale,
    addAuditLog,
    addCreditSale,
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

  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [barcodeInput, setBarcodeInput] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const getStock = (productId: string) => {
    const stock = branchStocks.find(
      (bs) => bs.productId === productId && bs.branchId === activeBranchId
    );
    return stock?.quantity || 0;
  };

  const filteredProducts = products.filter((product) => {
    if (!product.isActive) return false;
    const stock = getStock(product.id);
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.barcode.includes(searchTerm);
    return matchesSearch && stock > 0;
  });

  const cartTotal = cart.reduce((sum, item) => {
    const itemTotal = item.product.sellingPrice * item.quantity - item.discount;
    const vatAmount = (itemTotal * settings.taxRate) / 100;
    return sum + itemTotal + vatAmount;
  }, 0);

  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.sellingPrice * item.quantity,
    0
  );

  const cartDiscount = cart.reduce((sum, item) => sum + item.discount, 0);

  const cartVat = cart.reduce((sum, item) => {
    const itemTotal = item.product.sellingPrice * item.quantity - item.discount;
    return sum + (itemTotal * settings.taxRate) / 100;
  }, 0);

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
      setCart([...cart, { product, quantity: 1, discount: 0 }]);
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
    const newQuantity = parseFloat(value);
    if (isNaN(newQuantity) || newQuantity <= 0) return;
    if (newQuantity > stock) return;
    setCart(
      cart.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: parseFloat(newQuantity.toFixed(4)) }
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
    if (cart.length === 0) return;

    // Validate credit sale requires a customer
    if (paymentMethod === 'credit' && amountPaid < cartTotal && !selectedCustomer) {
      alert('Credit sales require a customer to be selected. Please choose a customer.');
      return;
    }

    const saleId = `sale-${Date.now()}`;
    const saleBranch = branches.find((b) => b.id === activeBranchId);
    const sale = {
      id: saleId,
      invoiceNumber: generateInvoiceNumber(activeBranchId, saleBranch?.name),
      branchId: activeBranchId,
      customerId: selectedCustomer || undefined,
      userId: currentUser?.id || '',
      items: cart.map((item) => {
        const itemTotal = item.product.sellingPrice * item.quantity - item.discount;
        const vatAmount = (itemTotal * settings.taxRate) / 100;
        return {
          id: `si-${Date.now()}-${item.product.id}`,
          productId: item.product.id,
          quantity: item.quantity,
          unitPrice: item.product.sellingPrice,
          discount: item.discount,
          vatAmount,
          total: itemTotal + vatAmount,
        };
      }),
      subtotal: cartSubtotal,
      totalDiscount: cartDiscount,
      totalVat: cartVat,
      totalAmount: cartTotal,
      amountPaid,
      // For credit sales, balance is negative (amount owed)
      balance: amountPaid - cartTotal,
      paymentMethod,
      profit: cart.reduce((sum, item) => {
        return (
          sum +
          (item.product.sellingPrice - item.product.buyingPrice) * item.quantity -
          item.discount
        );
      }, 0),
      createdAt: new Date().toISOString(),
      isReturned: false,
    };

    createSale(sale);

    // If this is a credit sale with an outstanding balance, create a credit record
    if (paymentMethod === 'credit' && amountPaid < cartTotal && selectedCustomer) {
      const outstandingBalance = cartTotal - amountPaid;
      addCreditSale({
        id: `credit-${Date.now()}`,
        saleId: saleId,
        customerId: selectedCustomer,
        branchId: activeBranchId,
        totalAmount: cartTotal,
        amountPaid: amountPaid,
        balance: outstandingBalance,
        status: (amountPaid > 0 ? 'partial' : 'pending') as 'pending' | 'partial' | 'paid',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }

    addAuditLog({
      id: `log-${Date.now()}`,
      action: 'sale_created',
      module: 'sales',
      description: `Sale ${sale.invoiceNumber} created for ${formatCurrency(sale.totalAmount)}${paymentMethod === 'credit' && amountPaid < cartTotal ? ` (CREDIT - Outstanding: ${formatCurrency(cartTotal - amountPaid)})` : ''}`,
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
  };

  const handleQuickAmount = (amount: number) => {
    setAmountPaid(amount);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-180px)]">
      {/* Products Section */}
      <div className="flex-1 flex flex-col">
        {/* Search & Barcode */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 mb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="relative">
              <QrCode
                size={18}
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
                className="w-full sm:w-48 pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
          </div>
        </div>

        {/* Admin Branch Selector */}
        {isAdmin && (
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Selling From Branch:
              </span>
              <select
                value={selectedBranchId}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value);
                  setCart([]); // Clear cart when switching branches
                }}
                className="px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm font-medium"
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-500">
                Stock and sales will be recorded for this branch
              </span>
            </div>
          </div>
        )}

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((product) => {
              const stock = getStock(product.id);
              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  className="p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-all text-left group"
                >
                  <div className="w-12 h-12 bg-slate-200 dark:bg-slate-600 rounded-lg flex items-center justify-center mb-2 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-800/30 overflow-hidden">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ShoppingCart
                        size={20}
                        className="text-slate-400 group-hover:text-emerald-500"
                      />
                    )}
                  </div>
                  <p className="font-medium text-slate-800 dark:text-white text-sm truncate">
                    {product.name}
                  </p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {formatCurrency(product.sellingPrice)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Stock: {stock}
                  </p>
                </button>
              );
            })}
          </div>
          {filteredProducts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <ShoppingCart size={48} className="mb-4 opacity-50" />
              <p>No products found</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <div className="lg:w-96 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col">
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
                      {formatCurrency(item.product.sellingPrice)} each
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
                      value={item.quantity}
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
                    {formatCurrency(item.product.sellingPrice * item.quantity)}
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
                <span className="text-slate-500">VAT ({settings.taxRate}%)</span>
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
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                  Payment
                </h3>
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>
            </div>
            <div className="p-6">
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
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg text-2xl font-bold text-center focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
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
              {amountPaid > 0 && (
                <div
                  className={`p-4 rounded-xl text-center mb-4 ${
                    amountPaid >= cartTotal
                      ? 'bg-emerald-50 dark:bg-emerald-900/20'
                      : 'bg-red-50 dark:bg-red-900/20'
                  }`}
                >
                  <p
                    className={`text-sm ${
                      amountPaid >= cartTotal
                        ? 'text-emerald-600'
                        : 'text-red-600'
                    }`}
                  >
                    {amountPaid >= cartTotal ? 'Change' : 'Remaining'}
                  </p>
                  <p
                    className={`text-2xl font-bold ${
                      amountPaid >= cartTotal
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {formatCurrency(Math.abs(amountPaid - cartTotal))}
                  </p>
                </div>
              )}

              {/* For credit sales, show different label */}
              {paymentMethod === 'credit' && amountPaid < cartTotal && (
                <div className="mb-3 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                  <p className="text-sm text-orange-700 dark:text-orange-400 flex items-start gap-2">
                    <CreditCard size={16} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>Credit Sale:</strong> Outstanding balance of{' '}
                      <strong>{formatCurrency(cartTotal - amountPaid)}</strong> will be added to customer's credit account.
                    </span>
                  </p>
                </div>
              )}

              <button
                onClick={handlePayment}
                disabled={cart.length === 0 || (paymentMethod !== 'credit' && amountPaid < cartTotal)}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Check size={20} />
                {paymentMethod === 'credit' && amountPaid < cartTotal ? 'Complete Credit Sale' : 'Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && lastSale && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm">
            {/* Receipt Content */}
            <div className="p-6" id="receipt">
              <div className="text-center mb-4">
                {settings.logoUrl && (
                  <img
                    src={settings.logoUrl}
                    alt="Company logo"
                    className="mx-auto mb-2 h-16 w-auto object-contain"
                  />
                )}
                <h2 className="text-xl font-bold">{settings.businessName || 'JJ Fresh Chemicals'}</h2>
                {settings.businessAddress && (
                  <p className="text-xs text-slate-500">{settings.businessAddress}</p>
                )}
                {settings.businessPhone && (
                  <p className="text-xs text-slate-500">{settings.businessPhone}</p>
                )}
                {settings.businessEmail && (
                  <p className="text-xs text-slate-500">{settings.businessEmail}</p>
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
                        <span className="font-medium">{product?.name}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>
                          {item.quantity} x {formatCurrency(item.unitPrice)}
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
                  <span className="text-slate-500">Paid:</span>
                  <span>{formatCurrency(lastSale.amountPaid)}</span>
                </div>
                {/* Show Change for cash sales (positive balance) */}
                {lastSale.balance > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Change:</span>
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
                {settings.receiptFooter ? (
                  <p>{settings.receiptFooter}</p>
                ) : (
                  <>
                    <p>Thank you for shopping with us!</p>
                    <p>Visit us again</p>
                  </>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-4 border-t border-slate-200 flex gap-3">
              <button
                onClick={printReceipt}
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
      )}
    </div>
  );
};
