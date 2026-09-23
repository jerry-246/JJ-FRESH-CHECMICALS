import React, { useState, useEffect } from 'react';
import { Home, ShoppingCart, Package, BarChart3, ClipboardList } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { InstallPrompt } from '../PWA/InstallPrompt';

interface LayoutProps {
  children: React.ReactNode;
  activePage: string;
  onPageChange: (page: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  activePage,
  onPageChange,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const pageTitles: Record<string, string> = {
    dashboard: 'Dashboard',
    pos: 'Point of Sale',
    products: 'Products',
    categories: 'Categories',
    suppliers: 'Suppliers',
    customers: 'Customers',
    stock: 'Stock Management',
    'stock-request': 'Request Stock',
    'stock-approval': 'Stock Approval (HQ)',
    capital: 'Capital & Account',
    transfers: 'Stock Transfers',
    sales: 'Sales History',
    expenses: 'Expenses',
    credits: 'Credit Sales',
    reports: 'Reports',
    notifications: 'Notifications',
    users: 'User Management',
    audit: 'Audit Trail',
    settings: 'Settings',
  };

  return (
    <div className={`flex h-screen bg-slate-100 dark:bg-slate-900 ${isDarkMode ? 'dark' : ''}`}>
      <Sidebar
        activePage={activePage}
        onPageChange={onPageChange}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onMenuClick={() => setSidebarOpen(true)}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          pageTitle={pageTitles[activePage] || 'Dashboard'}
          onNavigate={onPageChange}
        />

        <main className="flex-1 overflow-auto p-3 sm:p-4 lg:p-6 pb-20 sm:pb-6">
          {children}
        </main>

        {/* Mobile Bottom Navigation for Android */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 z-40">
          <div className="flex justify-around items-center py-2">
            {[
              { id: 'dashboard', label: 'Home', icon: <Home size={20} /> },
              { id: 'pos', label: 'POS', icon: <ShoppingCart size={20} /> },
              { id: 'products', label: 'Products', icon: <Package size={20} /> },
              { id: 'sales', label: 'Sales', icon: <BarChart3 size={20} /> },
              { id: 'expenses', label: 'Expenses', icon: <ClipboardList size={20} /> },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => onPageChange(item.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1 min-w-[60px] ${
                  activePage === item.id
                    ? 'text-emerald-500'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span>{item.icon}</span>
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
        <InstallPrompt />
      </div>
    </div>
  );
};
