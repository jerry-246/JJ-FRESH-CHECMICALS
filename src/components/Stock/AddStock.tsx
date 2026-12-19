import React, { useMemo, useState } from 'react';
import { Plus, ShieldAlert } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { formatQuantity, snapQty } from '../../data/seedData';
import { FormError } from '../ui/FormError';

export const AddStock: React.FC = () => {
  const {
    products,
    branches,
    branchStocks,
    stockMovements,
    currentUser,
    updateBranchStock,
    addAuditLog,
  } = useStore();

  const [branchId, setBranchId] = useState(() => branches[0]?.id || '');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('');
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
  const projectedStock = snapQty(currentStock + parsedQuantity);

  const recentAdditions = useMemo(() => {
    return stockMovements
      .filter((movement) => movement.movementType === 'manual_add')
      .filter((movement) => !branchId || movement.branchId === branchId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
  }, [stockMovements, branchId]);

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
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError('Please provide a reason, for example “New delivery” or “Supplier return”.');
      return;
    }

    updateBranchStock(
      selectedProduct.id,
      branchId,
      parsedQuantity,
      'manual_add',
      trimmedReason
    );

    addAuditLog({
      id: `audit-stock-add-${Date.now()}`,
      action: 'stock_added',
      module: 'Stock',
      description: `Added ${formatQuantity(parsedQuantity)} ${selectedProduct.name} to ${selectedBranch.name} (${trimmedReason}). Stock ${formatQuantity(currentStock)} → ${formatQuantity(projectedStock)}.`,
      userId: currentUser.id,
      branchId,
      metadata: {
        productId: selectedProduct.id,
        quantity: parsedQuantity,
        previousStock: currentStock,
        newStock: projectedStock,
        reason: trimmedReason,
      },
      createdAt: new Date().toISOString(),
    });

    setSuccess(`${formatQuantity(parsedQuantity)} ${selectedProduct.name} added to ${selectedBranch.name}.`);
    setQuantity('');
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          </div>
          {selectedProduct && !stockRow && (
            <p className="text-xs text-slate-500 mt-2">No stock record exists yet; adding stock will create one.</p>
          )}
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
          <h3 className="font-semibold text-slate-800 dark:text-white">Recent manual additions</h3>
          <p className="text-sm text-slate-500">Last 5 stock additions for {selectedBranch?.name || 'the selected branch'}.</p>
        </div>
        {recentAdditions.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No manual additions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {recentAdditions.map((movement) => {
              const product = products.find((item) => item.id === movement.productId);
              const branch = branches.find((item) => item.id === movement.branchId);
              return (
                <div key={movement.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-white">{product?.name || movement.productId}</p>
                    <p className="text-xs text-slate-500">
                      {branch?.name} · {new Date(movement.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-emerald-600">+{formatQuantity(movement.quantity)}</p>
                    <p className="text-xs text-slate-500">{movement.reason}</p>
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
