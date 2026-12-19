import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useStore } from './store/useStore';
import { isSupabaseConfigured } from './services/supabase';
import { startAutoSync, stopAutoSync } from './services/autoSync';
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary';
import { Login } from './components/Login/Login';
import { Layout } from './components/Layout/Layout';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Products } from './components/Products/Products';
import { Categories } from './components/Categories/Categories';
import { Suppliers } from './components/Suppliers/Suppliers';
import { Customers } from './components/Customers/Customers';
import { PointOfSale } from './components/POS/PointOfSale';
import { StockManagement } from './components/Stock/StockManagement';
import { AddStock } from './components/Stock/AddStock';
import { Transfers } from './components/Transfers/Transfers';
import { SalesHistory } from './components/Sales/SalesHistory';
import { TodaySales } from './components/Sales/TodaySales';
import { Reports } from './components/Reports/Reports';
import { Notifications } from './components/Notifications/Notifications';
import { Users } from './components/Users/Users';
import { AuditTrail } from './components/Audit/AuditTrail';
import { Settings } from './components/Settings/Settings';
import { Expenses } from './components/Expenses/Expenses';
import { CreditSales } from './components/CreditSales/CreditSales';
import { CapitalAccount } from './components/Capital/CapitalAccount';
import { StockRequests } from './components/Stock/StockRequests';
import { StockApproval } from './components/Stock/StockApproval';
import { QuickSalesManager } from './components/QuickSales/QuickSalesManager';
import { CashCredits } from './components/CashCredits/CashCredits';
import { Branches } from './components/Branches/Branches';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { can, PAGE_PERMISSIONS } from './utils/permissions';

const AccessDenied: React.FC<{ onHome: () => void }> = ({ onHome }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-3">
    <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
      <ShieldAlert size={32} className="text-red-500" />
    </div>
    <h2 className="text-xl font-semibold text-slate-800 dark:text-white">Access Denied</h2>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
      You don't have permission to access this section. Please contact your administrator if you need access.
    </p>
    <button
      onClick={onHome}
      className="mt-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg flex items-center gap-2 transition-colors"
    >
      <ArrowLeft size={18} />
      Back to Dashboard
    </button>
  </div>
);

function App() {
  const { isAuthenticated, isBootSyncing, currentUser } = useStore();
  const [activePage, setActivePage] = useState(() => {
    const page = new URLSearchParams(window.location.search).get('page');
    return page || 'dashboard';
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    startAutoSync();
    return () => stopAutoSync();
  }, [isAuthenticated]);

  if (!isSupabaseConfigured) {
    return <div style={{ padding: 40, textAlign: 'center', fontSize: 18 }}>Supabase is not configured. Check environment variables.</div>;
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  if (isBootSyncing) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-900">
        <Loader2 size={28} className="animate-spin text-emerald-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Syncing data from server…</p>
      </div>
    );
  }

  const renderPage = () => {
    // Direct stock addition is admin-only, even if stock.manage was granted to another role.
    if (activePage === 'add-stock' && currentUser?.role !== 'admin') {
      return <AccessDenied onHome={() => setActivePage('dashboard')} />;
    }
    // Sales reps should not access full sales history window.
    if (activePage === 'sales' && currentUser?.role !== 'admin') {
      return <AccessDenied onHome={() => setActivePage('dashboard')} />;
    }
    const pagePerm = PAGE_PERMISSIONS[activePage];
    if (pagePerm && !can(currentUser, pagePerm)) {
      return <AccessDenied onHome={() => setActivePage('dashboard')} />;
    }
    switch (activePage) {
      case 'dashboard':
        return <Dashboard onNavigate={setActivePage} />;
      case 'pos':
        return <PointOfSale />;
      case 'products':
        return <Products />;
      case 'categories':
        return <Categories />;
      case 'suppliers':
        return <Suppliers />;
      case 'customers':
        return <Customers />;
      case 'stock':
        return <StockManagement />;
      case 'add-stock':
        return <AddStock />;
      case 'stock-request':
        return <StockRequests />;
      case 'stock-approval':
        return <StockApproval />;
      case 'quick-sales':
        return <QuickSalesManager />;
      case 'capital':
        return <CapitalAccount />;
      case 'branches':
        return <Branches />;
      case 'transfers':
        return <Transfers />;
      case 'sales':
        return <SalesHistory />;
      case 'today-sales':
        return <TodaySales onNavigate={setActivePage} />;
      case 'expenses':
        return <Expenses />;
      case 'credits':
        return <CreditSales />;
      case 'cash-credits':
        return <CashCredits />;
      case 'reports':
        return <Reports />;
      case 'notifications':
        return <Notifications />;
      case 'users':
        return <Users />;
      case 'audit':
        return <AuditTrail />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout activePage={activePage} onPageChange={setActivePage}>
      <ErrorBoundary key={activePage} label={activePage === 'dashboard' ? 'Dashboard' : activePage}>
        {renderPage()}
      </ErrorBoundary>
    </Layout>
  );
}

export default App;
