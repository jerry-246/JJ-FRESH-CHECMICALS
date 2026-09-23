import { useState, useEffect } from 'react';
import { useStore } from './store/useStore';
import { Login } from './components/Login/Login';
import { Layout } from './components/Layout/Layout';
import { supabase } from './services/supabase';
import { flushPending } from './services/api';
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

// Pages only administrators may open (must match the sidebar guards; enforced
// here too so editing ?page=... cannot bypass role checks).
const ADMIN_ONLY_PAGES = new Set([
  'stock', 'stock-approval', 'capital', 'transfers', 'credits',
  'reports', 'users', 'audit', 'settings',
]);

function App() {
  const { isAuthenticated, currentUser, refreshData } = useStore();
  const isAdmin = currentUser?.role === 'admin';
  const [activePage, setActivePage] = useState(() => {
    const page = new URLSearchParams(window.location.search).get('page');
    return page || 'dashboard';
  });

  // Cloud sync: load fresh DB data on boot (when a session is restored), then
  // poll periodically and merge Supabase realtime change events. Replays any
  // writes that failed while offline.
  useEffect(() => {
    if (!isAuthenticated) return;
    let busy = false;
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        await Promise.all([refreshData(), flushPending()]);
      } finally {
        busy = false;
      }
    };

    refresh();

    const interval = setInterval(refresh, 15000);

    const channel = supabase
      .channel('data-sync')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => {
        void refresh();
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, refreshData]);

  if (!isAuthenticated) {
    return <Login />;
  }

  // Cashiers get the dashboard even if they tamper with ?page=.
  const resolvedPage = isAdmin || !ADMIN_ONLY_PAGES.has(activePage) ? activePage : 'dashboard';

  const renderPage = () => {
    switch (resolvedPage) {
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
    <Layout activePage={resolvedPage} onPageChange={setActivePage}>
      {renderPage()}
    </Layout>
  );
}

export default App;
