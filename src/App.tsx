import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useStore } from './store/useStore';
import { isSupabaseConfigured } from './services/supabase';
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
import { Transfers } from './components/Transfers/Transfers';
import { SalesHistory } from './components/Sales/SalesHistory';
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

function App() {
  const { isAuthenticated, isBootSyncing } = useStore();
  const [activePage, setActivePage] = useState(() => {
    const page = new URLSearchParams(window.location.search).get('page');
    return page || 'dashboard';
  });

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
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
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
      case 'stock-request':
        return <StockRequests />;
      case 'stock-approval':
        return <StockApproval />;
      case 'quick-sales':
        return <QuickSalesManager />;
      case 'capital':
        return <CapitalAccount />;
      case 'transfers':
        return <Transfers />;
      case 'sales':
        return <SalesHistory />;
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
