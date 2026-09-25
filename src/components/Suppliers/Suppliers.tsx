import React, { useState, useMemo } from 'react';
import { Plus, Edit2, Truck, X, Save, Phone, Mail, MapPin, Power, Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Supplier } from '../../types';
import { SearchBox, ViewToggle, ViewMode } from '../ui/Toolbar';
import { FormError } from '../ui/FormError';
import { ConfirmDialog } from '../ui/ConfirmDialog';

export const Suppliers: React.FC = () => {
  const { suppliers, products, currentUser, addSupplier, updateSupplier, activateSupplier, deactivateSupplier, deleteSupplier } = useStore();
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [view, setView] = useState<ViewMode>('grid');
  const [error, setError] = useState('');
  const [confirmAction, setConfirmAction] = useState<{ type: 'deactivate' | 'activate' | 'delete'; supplier: Supplier } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  });

  const isAdmin = currentUser?.role === 'admin';

  const filteredSuppliers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return suppliers;
    return suppliers.filter((s) =>
      s.name.toLowerCase().includes(term) ||
      s.contactPerson.toLowerCase().includes(term) ||
      s.phone.toLowerCase().includes(term) ||
      (s.email || '').toLowerCase().includes(term)
    );
  }, [suppliers, searchTerm]);

  const confirmDialog = useMemo(() => {
    if (!confirmAction) return null;
    const { type, supplier } = confirmAction;
    if (type === 'activate') {
      return {
        title: 'Activate supplier',
        message: `Activate "${supplier.name}" again? They will be available for new products and appear in lists.`,
        confirmLabel: 'Activate',
        tone: 'primary' as const,
        onConfirm: () => { activateSupplier(supplier.id); setConfirmAction(null); },
      };
    }
    if (type === 'deactivate') {
      return {
        title: 'Deactivate supplier',
        message: `Deactivate "${supplier.name}"? They will be hidden from new selections, but their history and linked products stay intact.`,
        confirmLabel: 'Deactivate',
        tone: 'danger' as const,
        onConfirm: () => { deactivateSupplier(supplier.id); setConfirmAction(null); },
      };
    }
    const linkedCount = products.filter((p) => p.supplierId === supplier.id).length;
    const linkNote = linkedCount > 0
      ? `${linkedCount} product(s) are linked to this supplier. Deleting it leaves those products without a supplier ("Unknown"). `
      : '';
    return {
      title: 'Delete supplier permanently?',
      message: `${linkNote}Deleting removes the supplier record entirely. Deactivating is safer than deleting.`,
      confirmLabel: 'Yes, delete',
      tone: 'danger' as const,
      onConfirm: () => { deleteSupplier(supplier.id); setConfirmAction(null); },
    };
  }, [confirmAction, products, activateSupplier, deactivateSupplier, deleteSupplier]);

  const openModal = (supplier?: Supplier) => {
    setError('');
    if (supplier) {
      setEditingSupplier(supplier);
      setFormData({
        name: supplier.name,
        contactPerson: supplier.contactPerson,
        phone: supplier.phone,
        email: supplier.email,
        address: supplier.address,
      });
    } else {
      setEditingSupplier(null);
      setFormData({ name: '', contactPerson: '', phone: '', email: '', address: '' });
    }
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const name = formData.name.trim();
    if (!name) {
      setError('Supplier name is required.');
      return;
    }

    const payload = {
      name,
      contactPerson: formData.contactPerson.trim(),
      phone: formData.phone.trim(),
      email: formData.email.trim(),
      address: formData.address.trim(),
    };

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, payload);
    } else {
      addSupplier({
        ...payload,
        id: `sup-${Date.now()}`,
        isActive: true,
        createdAt: new Date().toISOString(),
      });
    }
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Suppliers</h2>
          <p className="text-slate-500">{filteredSuppliers.length} suppliers</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors self-start sm:self-auto"
          >
            <Plus size={18} />
            Add Supplier
          </button>
        )}
      </div>

      {/* Search + View Toggle */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row gap-3">
          <SearchBox
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search by name, contact, phone, or email..."
          />
          <ViewToggle view={view} onChange={setView} className="self-start sm:self-auto" />
        </div>
      </div>

      {view === 'list' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Supplier</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase hidden sm:table-cell">Phone</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase hidden lg:table-cell">Address</th>
                  {isAdmin && (
                    <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 ${supplier.isActive ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-slate-100 dark:bg-slate-700'} rounded-lg flex items-center justify-center shrink-0`}>
                          <Truck size={18} className={supplier.isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-white truncate flex items-center gap-2">
                            {supplier.name}
                            {!supplier.isActive && (
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                                Inactive
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">{supplier.contactPerson}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-400 hidden sm:table-cell">{supplier.phone}</td>
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-400 hidden md:table-cell">{supplier.email}</td>
                    <td className="px-4 py-4 text-slate-600 dark:text-slate-400 hidden lg:table-cell max-w-xs truncate">{supplier.address}</td>
                    {isAdmin && (
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openModal(supplier)}
                            title="Edit supplier"
                            className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmAction({ type: supplier.isActive ? 'deactivate' : 'activate', supplier })}
                            title={supplier.isActive ? 'Deactivate supplier' : 'Activate supplier'}
                            className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg"
                          >
                            <Power size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmAction({ type: 'delete', supplier })}
                            title="Delete supplier"
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              {filteredSuppliers.length === 0 && (
                <tbody>
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      {searchTerm ? 'No suppliers match your search.' : 'No suppliers yet. Add your first supplier to get started.'}
                    </td>
                  </tr>
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {view === 'grid' && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSuppliers.map((supplier) => (
          <div
            key={supplier.id}
            className={`bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm border dark:border-slate-700 hover:shadow-md transition-shadow ${
              supplier.isActive ? 'border-slate-200' : 'border-slate-200 opacity-70'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 ${supplier.isActive ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-slate-100 dark:bg-slate-700'} rounded-lg flex items-center justify-center`}>
                  <Truck size={24} className={supplier.isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
                    {supplier.name}
                    {!supplier.isActive && (
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                        Inactive
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-slate-500">Contact: {supplier.contactPerson}</p>
                </div>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openModal(supplier)}
                    title="Edit supplier"
                    className="p-1.5 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => setConfirmAction({ type: supplier.isActive ? 'deactivate' : 'activate', supplier })}
                    title={supplier.isActive ? 'Deactivate supplier' : 'Activate supplier'}
                    className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg"
                  >
                    <Power size={16} />
                  </button>
                  <button
                    onClick={() => setConfirmAction({ type: 'delete', supplier })}
                    title="Delete supplier"
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Phone size={14} />
                <span>{supplier.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <Mail size={14} />
                <span>{supplier.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <MapPin size={14} />
                <span>{supplier.address}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {view === 'grid' && filteredSuppliers.length === 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl p-10 text-center text-slate-500 border border-slate-200 dark:border-slate-700">
          {searchTerm ? 'No suppliers match your search.' : 'No suppliers yet. Add your first supplier to get started.'}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 overflow-y-auto flex items-start justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-md my-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                  {editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
                </h3>
                <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">
                  <X size={20} className="text-slate-400" />
                </button>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {[
                { label: 'Company Name', key: 'name', type: 'text' },
                { label: 'Contact Person', key: 'contactPerson', type: 'text' },
                { label: 'Phone', key: 'phone', type: 'tel' },
                { label: 'Email', key: 'email', type: 'email' },
                { label: 'Address', key: 'address', type: 'text' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {field.label} *
                  </label>
                  <input
                    type={field.type}
                    required
                    value={(formData as any)[field.key]}
                    onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                  />
                </div>
              ))}
<FormError message={error} />
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg flex items-center gap-2">
                  <Save size={18} />
                  {editingSupplier ? 'Update' : 'Add'} Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && (
        <ConfirmDialog
          isOpen
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          tone={confirmDialog.tone}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
};
