import React, { useMemo, useState } from 'react';
import { Plus, ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { formatCurrency, formatQuantity, snapQty } from '../../data/seedData';
import { FormError } from '../ui/FormError';

export const AddStock: React.FC = () => {
  const {
    products,
    branches,
    branchStocks,

    stockAdditions,
    currentUser,
    updateBranchStock,
    addAuditLog,
    addExpense,
    addStockAddition,
  } = useStore();

  const [branchId, setBranchId] = useState(() => branches[0]?.id || '');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const activeProducts = useMemo(
    () => products.filter((product) => product.isActive),
    [products]
  );

  const selectedProduct = activeProducts.find((product) => product.id === productId);
  const selectedBranch = branches.find((branch) => branch.id === branchId);
  const stockRow = branchStocks.find(
    (stock) => stock.productId === productId && stock.branchId === branchId
  );
  const currentStock = stockRow?.quantity || 0;
  const parsedQuantity = snapQty(Number(quantity) || 0);
  const parsedUnitCost = Number(unitCost) || 0;
  const totalCost = Math.round(parsedQuantity * parsedUnitCost);
  const projectedStock = snapQty(currentStock + parsedQuantity);

  const recentAdditions = useMemo(() => {
    return stockAdditions
      .filter((addition) => !branchId || addition.branchId === branchId)
      .sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || ''))
      .slice(0, 5);
  }, [stockAdditions, branchId]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!isAdmin || !currentUser) {
      setError('Only administrators can add stock.');
      return;
    }
    if (!branchId || !selectedBranch) {
      setError('Select the branch receiving the stock.');
      return;
    }
    if (!selectedProduct) {
      setError('Select a product.');
      return;
    }
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError('Enter a quantity greater than zero. Fractions such as 1.5 are supported.');
      return;
    }
    if (!Number.isFinite(parsedUnitCost) || parsedUnitCost < 0) {
      setError('Enter a valid unit cost (0 if unknown).');
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError('Please provide a reason, for example "New delivery" or "Supplier return".');
      return;
    }

    const now = new Date().toISOString();
    const additionId = `sa-${Date.now()}`;
    const totalCostValue = Math.round(parsedQuantity * parsedUnitCost);

    updateBranchStock(
      selectedProduct.id,
      branchId,
      parsedQuantity,
      'manual_add',
      `${trimmedReason} (cost ${formatCurrency(totalCostValue)})`
    );

    addStockAddition({
      id: additionId,
      requestId: 'manual',
      branchId,
      addedBy: currentUser.id,
      items: [{ productId: selectedProduct.id, quantity: parsedQuantity, unitCost: parsedUnitCost }],
      totalCost: totalCostValue,
      addedAt: now,
    });

    if (totalCostValue > 0) {
      addExpense({
        id: `exp-stock-${Date.now()}`,
        branchId,
        category: 'Stock Purchase',
        description: `Stock purchase: ${formatQuantity(parsedQuantity)} x ${selectedProduct.name} @ ${formatCurrency(parsedUnitCost)} (${trimmedReason})`,
        amount: totalCostValue,
        date: now.split('T')[0],
        recordedBy: currentUser.id,
        createdAt: now,
      });
    }

    addAuditLog({
      id: `audit-stock-add-${Date.now()}`,
      action: 'stock_added',
      module: 'Stock',
      description: `Added ${formatQuantity(parsedQuantity)} ${selectedProduct.name} to ${selectedBranch.name} (cost ${formatCurrency(totalCostValue)}). ${trimmedReason}. Stock ${formatQuantity(currentStock)} -> ${formatQuantity(projectedStock)}.`,
      userId: currentUser.id,
      branchId,
      metadata: {
        productId: selectedProduct.id,
        quantity: parsedQuantity,
        previousStock: currentStock,
        newStock: projectedStock,
        reason: trimmedReason,
        unitCost: parsedUnitCost,
        totalCost: totalCostValue,
        stockAdditionId: additionId,
      },
      createdAt: now,
    });

    setSuccess(`${formatQuantity(parsedQuantity)} ${selectedProduct.name} added to ${selectedBranch.name}. Cost ${formatCurrency(totalCostValue)} recorded and deducted from cash at hand.`);
    setQuantity('');
    setUnitCost('');
    setReason('');
  };

  if (!isAdmin) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center gap-3">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
          <ShieldAlert size={32} className="text-red-500" />
        </div>
        <h2 className="text-xl font-semibold text-slate-800 dark:text-white">Admin access only</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Adding stock directly is restricted to administrators. Ask an administrator to add stock or approve a stock request.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Add Stock</h2>
          <p className="text-slate-500">Admin-only: add new units to a branch inventory.</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-800 rounded-xl p-4 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="add-stock-branch">
              Branch *
            </label>
            <select
              id="add-stock-branch"
              value={branchId}
              onChange={(event) => { setBranchId(event.target.value); setSuccess(''); }}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
            >
              <option value="">Select a branch</option>
              {branches.filter((branch) => branch.isActive).map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="add-stock-product">
              Product *
            </label>
            <select
              id="add-stock-product"
              value={productId}
              onChange={(event) => { setProductId(event.target.value); setSuccess(''); }}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
            >
              <option value="">Select a product</option>
              {activeProducts.map((product) => (
                <option key={product.id} value={product.id}>{product.name} ({product.sku})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="add-stock-quantity">
              Quantity to add *
            </label>
            <input
              id="add-stock-quantity"
              type="number"
              min="0.0001"
              step="0.0001"
              value={quantity}
              onChange={(event) => { setQuantity(event.target.value); setSuccess(''); }}
              className="w-full px-4 py-2 text-xl font-bold text-center bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              placeholder="0.0000"
            />
            <p className="text-xs text-slate-500 mt-1">Supports fractions, e.g. 1.5 kg or 2.25 litres.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="add-stock-unit-cost">
              Unit cost (UGX) *
            </label>
            <input
              id="add-stock-unit-cost"
              type="number"
              min="0"
              step="0.01"
              value={unitCost}
              onChange={(event) => { setUnitCost(event.target.value); setSuccess(''); }}
              className="w-full px-4 py-2 text-xl font-bold text-center bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              placeholder={selectedProduct ? String(selectedProduct.buyingPrice || 0) : '0'}
            />
            <p className="text-xs text-slate-500 mt-1">Cost per unit for this purchase.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1" htmlFor="add-stock-reason">
              Reason *
            </label>
            <input
              id="add-stock-reason"
              type="text"
              value={reason}
              onChange={(event) => { setReason(event.target.value); setSuccess(''); }}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              placeholder="e.g. New delivery from supplier"
            />
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600 p-4">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {selectedProduct ? selectedProduct.name : 'Select a product to preview stock'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-500 dark:text-slate-400">
            <span>Current: <strong className="text-slate-800 dark:text-white">{formatQuantity(currentStock)}</strong></span>
            <span>Adding: <strong className="text-emerald-600">{formatQuantity(parsedQuantity)}</strong></span>
            <span>New total: <strong className="text-slate-800 dark:text-white">{formatQuantity(projectedStock)}</strong></span>
            <span>Total cost: <strong className="text-red-600">{formatCurrency(totalCost)}</strong></span>
          </div>
          {selectedProduct && !stockRow && (
            <p className="text-xs text-slate-500 mt-2">No stock record exists yet; adding stock will create one.</p>
          )}
          <p className="text-xs text-slate-500 mt-2">Saving will record a stock purchase receipt and deduct the cost from cash at hand (as a Stock Purchase expense).</p>
        </div>

        <FormError message={error} />
        {success && (
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400" role="status">{success}</p>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors"
          >
            <Plus size={18} />
            Add to Stock
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="font-semibold text-slate-800 dark:text-white">Recent stock purchase receipts</h3>
          <p className="text-sm text-slate-500">Last 5 stock additions for {selectedBranch?.name || 'the selected branch'}. Cost is deducted from cash at hand.</p>
        </div>
        {recentAdditions.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No stock additions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {recentAdditions.map((addition) => {
              const branch = branches.find((item) => item.id === addition.branchId);
              const names = addition.items.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                return `${product?.name || item.productId} x ${formatQuantity(item.quantity)}`;
              }).join(', ');
              const source = addition.requestId === 'manual' ? 'Manual add' : `Request ${addition.requestId}`;
              return (
                <div key={addition.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-white">{names || 'Stock addition'}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {branch?.name} · {new Date(addition.addedAt).toLocaleString()} · {source}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-600">-{formatCurrency(addition.totalCost || 0)}</p>
                    <p className="text-xs text-slate-500">Cash deducted</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};