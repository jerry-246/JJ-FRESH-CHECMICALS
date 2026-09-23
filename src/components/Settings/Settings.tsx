import React, { useState } from 'react';
import { Settings as SettingsIcon, Save, Building2, FileText, AlertTriangle, RotateCcw, Download, ImagePlus, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { clearAllData, uploadProductImage } from '../../services/api';

export const Settings: React.FC = () => {
  const { settings, updateSettings } = useStore();
  const [formData, setFormData] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [backupDone, setBackupDone] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setUploadError('');
    try {
      const url = await uploadProductImage(file, `logo-${Date.now()}`);
      setFormData({ ...formData, logoUrl: url });
    } catch (err) {
      console.error('Logo upload failed:', err);
      setUploadError(
        'Logo upload failed. Check your connection and that the Storage bucket is set up (run 0002_storage_product_images.sql).'
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleResetData = async () => {
    setResetting(true);
    try {
      await clearAllData();
    } catch (e) {
      console.warn('Cloud reset failed; continuing with local reset.', e);
    }
    localStorage.removeItem('jj-fresh-session');
    localStorage.removeItem('jj-fresh-pos-storage');
    localStorage.removeItem('jj-fresh-pending-ops');
    window.location.reload();
  };

  const handleBackup = () => {
    const s = useStore.getState();
    const backup = {
      exportedAt: new Date().toISOString(),
      app: 'JJ Fresh POS',
      data: {
        users: s.users, branches: s.branches, categories: s.categories,
        suppliers: s.suppliers, customers: s.customers, products: s.products,
        branchStocks: s.branchStocks, stockMovements: s.stockMovements,
        sales: s.sales, stockTransfers: s.stockTransfers, notifications: s.notifications,
        auditLogs: s.auditLogs, settings: s.settings, expenses: s.expenses,
        creditSales: s.creditSales, accountBalances: s.accountBalances,
        capitals: s.capitals, stockRequests: s.stockRequests, stockAdditions: s.stockAdditions,
      },
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jj-fresh-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setBackupDone(true);
    setTimeout(() => setBackupDone(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Settings</h2>
          <p className="text-slate-500">Configure your system preferences</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Business Information */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <Building2 size={20} className="text-slate-600 dark:text-slate-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white">Business Information</h3>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Business Name
              </label>
              <input
                type="text"
                value={formData.businessName}
                onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Address
              </label>
              <input
                type="text"
                value={formData.businessAddress}
                onChange={(e) => setFormData({ ...formData, businessAddress: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={formData.businessPhone}
                  onChange={(e) => setFormData({ ...formData, businessPhone: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.businessEmail}
                  onChange={(e) => setFormData({ ...formData, businessEmail: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Company Logo
              </label>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600 transition-colors">
                  <ImagePlus size={18} className="text-slate-500" />
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingLogo}
                    onChange={handleLogoChange}
                  />
                </label>
                {formData.logoUrl ? (
                  <>
                    <img
                      src={formData.logoUrl}
                      alt="Company logo"
                      className="w-16 h-16 rounded-lg object-contain border border-slate-200 dark:border-slate-600 bg-white p-1"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, logoUrl: '' })}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                      title="Remove logo"
                    >
                      <Trash2 size={18} />
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">No logo set — the business name will be used instead.</p>
                )}
              </div>
              {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
              <p className="text-xs text-slate-400 mt-1">
                Used on printed receipts and in the sidebar. Square images (e.g. 200x200px) work best.
              </p>
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <SettingsIcon size={20} className="text-slate-600 dark:text-slate-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white">System Settings</h3>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.taxRate}
                  onChange={(e) => setFormData({ ...formData, taxRate: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Currency
                </label>
                <input
                  type="text"
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Low Stock Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.lowStockThreshold}
                  onChange={(e) => setFormData({ ...formData, lowStockThreshold: Number(e.target.value) })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Data Backup */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <Download size={20} className="text-slate-600 dark:text-slate-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white">Data Backup</h3>
          </div>
          <div className="p-6">
            <p className="text-sm text-slate-500 mb-3">
              Download everything (users, products, sales, expenses, stock, settings) as a JSON file.
            </p>
            <button
              type="button"
              onClick={handleBackup}
              className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 text-sm transition-colors ${
                backupDone
                  ? 'bg-green-500'
                  : 'bg-slate-600 hover:bg-slate-700'
              }`}
            >
              <Download size={16} />
              {backupDone ? 'Downloaded!' : 'Download Backup'}
            </button>
          </div>
        </div>

        {/* Receipt Settings */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
            <FileText size={20} className="text-slate-600 dark:text-slate-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white">Receipt Settings</h3>
          </div>
          <div className="p-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Receipt Footer Message
              </label>
              <textarea
                value={formData.receiptFooter}
                onChange={(e) => setFormData({ ...formData, receiptFooter: e.target.value })}
                rows={2}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none resize-none"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className={`px-6 py-2.5 rounded-lg flex items-center gap-2 font-medium transition-colors ${
              saved
                ? 'bg-green-500 text-white'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white'
            }`}
          >
            <Save size={18} />
            {saved ? 'Saved!' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-red-200 dark:border-red-800 overflow-hidden">
        <div className="p-4 border-b border-red-200 dark:border-red-800 flex items-center gap-2 bg-red-50 dark:bg-red-900/20">
          <AlertTriangle size={20} className="text-red-600" />
          <h3 className="font-semibold text-red-800 dark:text-red-400">Danger Zone</h3>
        </div>
        <div className="p-6">
          <div className="mb-4">
            <p className="font-medium text-slate-800 dark:text-white mb-1">Reset All Data</p>
            <p className="text-sm text-slate-500 mb-3">
              This will permanently delete ALL data from the cloud database: sales, expenses, stock, users, settings, products and more. The database will be left empty — log in again to continue. This action cannot be undone. Download a backup first.
            </p>
          </div>
          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center gap-2 text-sm"
            >
              <RotateCcw size={16} />
              Reset All Data
            </button>
          ) : (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-sm font-medium text-red-800 dark:text-red-400 mb-3">
                Are you absolutely sure? This will delete ALL data from this device AND the cloud.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleResetData}
                  disabled={resetting}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white rounded-lg text-sm font-medium"
                >
                  {resetting ? 'Resetting...' : 'Yes, Reset Everything'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-300 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
