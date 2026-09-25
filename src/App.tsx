import { useState, useEffect } from 'react';
import { useStore } from './store/useStore';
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
  const { isAuthenticated } = useStore();
  const [activePage, setActivePage] = useState(() => {
    const page = new URLSearchParams(window.location.search).get('page');
    return page || 'dashboard';
  });

  // ===== CROSS-TAB SYNCHRONIZATION =====
  // Listen to localStorage changes from other tabs/windows
  // and refresh data in real-time when sales/expenses are added elsewhere
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'jj-fresh-pos-storage' && e.newValue) {
        // Force the store to rehydrate from the latest localStorage data
        useStore.persist.rehydrate();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Also poll for changes every 3 seconds as a fallback
    // This ensures HQ sees branch updates and vice versa
    const interval = setInterval(() => {
      useStore.persist.rehydrate();
    }, 3000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  if (!isAuthenticated) {
    return <Login />;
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
      {renderPage()}
    </Layout>
  );
}

export default App;
