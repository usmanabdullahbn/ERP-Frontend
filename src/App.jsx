import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Suppliers from './pages/Suppliers';
import Orders from './pages/Orders';
import Invoices from './pages/Invoices';
import PurchaseOrders from './pages/PurchaseOrders';
import Bills from './pages/Bills';
import Receipts from './pages/Receipts';
import Payments from './pages/Payments';
import Products from './pages/Products';
import Warehouses from './pages/Warehouses';
import Assembly from './pages/Assembly';
import StockAdjustments from './pages/StockAdjustments';
import Bank from './pages/Bank';
import ChartOfAccounts from './pages/ChartOfAccounts';
import Journal from './pages/Journal';
import JournalEntryView from './pages/JournalEntryView';
import JournalEntryPage from './pages/JournalEntryPage';
import ProjectSettlements from './pages/ProjectSettlements';
import ProjectReport from './pages/reports/ProjectReport';
import PrintPreviewModal from './components/PrintPreviewModal';
import Users from './pages/Users';
import Companies from './pages/Companies';

import TrialBalance from './pages/reports/TrialBalance';
import ProfitAndLoss from './pages/reports/ProfitAndLoss';
import SalesProfitLoss from './pages/reports/SalesProfitLoss';
import SalesSummary from './pages/reports/SalesSummary';
import PurchaseSummary from './pages/reports/PurchaseSummary';
import SalesInvoiceRegister from './pages/reports/SalesInvoiceRegister';
import PurchaseBillRegister from './pages/reports/PurchaseBillRegister';
import BalanceSheet from './pages/reports/BalanceSheet';
import StockSummary from './pages/reports/StockSummary';
import ItemActivity from './pages/reports/ItemActivity';
import PendingOrders from './pages/reports/PendingOrders';
import PendingPurchaseOrders from './pages/reports/PendingPurchaseOrders';
import SalesJournal from './pages/reports/SalesJournal';
import PurchaseJournal from './pages/reports/PurchaseJournal';
import BankActivity from './pages/reports/BankActivity';
import GeneralLedger from './pages/reports/GeneralLedger';
import CustomerLedger from './pages/reports/CustomerLedger';
import SupplierLedger from './pages/reports/SupplierLedger';
import AgedReceivables from './pages/reports/AgedReceivables';
import AgedPayables from './pages/reports/AgedPayables';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <PrintPreviewModal />
      <Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

        <Route path="/customers" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Customers /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Orders /></ProtectedRoute>} />
        <Route path="/orders/new" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Orders mode="new" /></ProtectedRoute>} />
        <Route path="/orders/:id" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Orders /></ProtectedRoute>} />
        <Route path="/orders/:id/edit" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Orders mode="edit" /></ProtectedRoute>} />
        <Route path="/invoices" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Invoices /></ProtectedRoute>} />
        <Route path="/invoices/new" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Invoices mode="new" /></ProtectedRoute>} />
        <Route path="/invoices/:id" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Invoices /></ProtectedRoute>} />
        <Route path="/invoices/:id/edit" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Invoices mode="edit" /></ProtectedRoute>} />
        <Route path="/receipts" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Receipts /></ProtectedRoute>} />
        <Route path="/receipts/new" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Receipts mode="new" /></ProtectedRoute>} />
        <Route path="/receipts/:id/edit" element={<ProtectedRoute permission={['sales.view', 'sales.manage']}><Receipts mode="edit" /></ProtectedRoute>} />

        <Route path="/suppliers" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Suppliers /></ProtectedRoute>} />
        <Route path="/purchase-orders" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><PurchaseOrders /></ProtectedRoute>} />
        <Route path="/purchase-orders/new" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><PurchaseOrders mode="new" /></ProtectedRoute>} />
        <Route path="/purchase-orders/:id" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><PurchaseOrders /></ProtectedRoute>} />
        <Route path="/purchase-orders/:id/edit" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><PurchaseOrders mode="edit" /></ProtectedRoute>} />
        <Route path="/bills" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Bills /></ProtectedRoute>} />
        <Route path="/bills/new" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Bills mode="new" /></ProtectedRoute>} />
        <Route path="/bills/:id" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Bills /></ProtectedRoute>} />
        <Route path="/bills/:id/edit" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Bills mode="edit" /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Payments /></ProtectedRoute>} />
        <Route path="/payments/new" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Payments mode="new" /></ProtectedRoute>} />
        <Route path="/payments/:id/edit" element={<ProtectedRoute permission={['purchases.view', 'purchases.manage']}><Payments mode="edit" /></ProtectedRoute>} />

        <Route path="/products" element={<ProtectedRoute permission={['inventory.view', 'inventory.manage']}><Products /></ProtectedRoute>} />
        <Route path="/warehouses" element={<ProtectedRoute permission={['inventory.view', 'inventory.manage']}><Warehouses /></ProtectedRoute>} />
        <Route path="/assembly" element={<ProtectedRoute permission={['inventory.view', 'inventory.manage']}><Assembly /></ProtectedRoute>} />
        <Route path="/stock-adjustments" element={<ProtectedRoute permission={['inventory.view', 'inventory.manage']}><StockAdjustments /></ProtectedRoute>} />

        <Route path="/bank" element={<ProtectedRoute permission={['banking.view', 'banking.manage']}><Bank /></ProtectedRoute>} />
        <Route path="/chart-of-accounts" element={<ProtectedRoute permission={['accounting.view', 'accounting.manage']}><ChartOfAccounts /></ProtectedRoute>} />
        <Route path="/journal" element={<ProtectedRoute permission={['accounting.view', 'accounting.manage']}><Journal /></ProtectedRoute>} />
        <Route path="/journal/new" element={<ProtectedRoute permission={['accounting.view', 'accounting.manage']}><JournalEntryPage /></ProtectedRoute>} />
        <Route path="/journal/:id/edit" element={<ProtectedRoute permission={['accounting.view', 'accounting.manage']}><JournalEntryPage /></ProtectedRoute>} />
        <Route path="/journal/:id" element={<ProtectedRoute permission={['accounting.view', 'accounting.manage']}><JournalEntryView /></ProtectedRoute>} />
        <Route path="/projects" element={<ProtectedRoute feature="project_deals" permission={['accounting.view', 'accounting.manage', 'sales.view', 'sales.manage']}><ProjectSettlements /></ProtectedRoute>} />
        <Route path="/projects/new" element={<ProtectedRoute feature="project_deals" permission={['accounting.view', 'accounting.manage', 'sales.view', 'sales.manage']}><ProjectSettlements mode="new" /></ProtectedRoute>} />
        <Route path="/projects/:id" element={<ProtectedRoute feature="project_deals" permission={['accounting.view', 'accounting.manage', 'sales.view', 'sales.manage']}><ProjectSettlements /></ProtectedRoute>} />
        <Route path="/projects/:id/edit" element={<ProtectedRoute feature="project_deals" permission={['accounting.view', 'accounting.manage', 'sales.view', 'sales.manage']}><ProjectSettlements mode="edit" /></ProtectedRoute>} />

        <Route path="/reports/trial-balance" element={<ProtectedRoute permission="reports.view"><TrialBalance /></ProtectedRoute>} />
        <Route path="/reports/profit-and-loss" element={<ProtectedRoute permission="reports.view"><ProfitAndLoss /></ProtectedRoute>} />
        <Route path="/reports/sales-profit-loss" element={<ProtectedRoute permission="reports.view"><SalesProfitLoss /></ProtectedRoute>} />
        <Route path="/reports/sales-summary" element={<ProtectedRoute permission="reports.view"><SalesSummary /></ProtectedRoute>} />
        <Route path="/reports/purchase-summary" element={<ProtectedRoute permission="reports.view"><PurchaseSummary /></ProtectedRoute>} />
        <Route path="/reports/invoice-register" element={<ProtectedRoute permission="reports.view"><SalesInvoiceRegister /></ProtectedRoute>} />
        <Route path="/reports/bill-register" element={<ProtectedRoute permission="reports.view"><PurchaseBillRegister /></ProtectedRoute>} />
        <Route path="/reports/balance-sheet" element={<ProtectedRoute permission="reports.view"><BalanceSheet /></ProtectedRoute>} />
        <Route path="/reports/stock-summary" element={<ProtectedRoute permission="reports.view"><StockSummary /></ProtectedRoute>} />
        <Route path="/reports/item-activity" element={<ProtectedRoute permission="reports.view"><ItemActivity /></ProtectedRoute>} />
        <Route path="/reports/pending-orders" element={<ProtectedRoute permission="reports.view"><PendingOrders /></ProtectedRoute>} />
        <Route path="/reports/pending-purchase-orders" element={<ProtectedRoute permission="reports.view"><PendingPurchaseOrders /></ProtectedRoute>} />
        <Route path="/reports/sales-journal" element={<ProtectedRoute permission="reports.view"><SalesJournal /></ProtectedRoute>} />
        <Route path="/reports/purchase-journal" element={<ProtectedRoute permission="reports.view"><PurchaseJournal /></ProtectedRoute>} />
        <Route path="/reports/bank-activity" element={<ProtectedRoute permission="reports.view"><BankActivity /></ProtectedRoute>} />
        <Route path="/reports/general-ledger" element={<ProtectedRoute permission="reports.view"><GeneralLedger /></ProtectedRoute>} />
        <Route path="/reports/customer-ledger" element={<ProtectedRoute permission="reports.view"><CustomerLedger /></ProtectedRoute>} />
        <Route path="/reports/supplier-ledger" element={<ProtectedRoute permission="reports.view"><SupplierLedger /></ProtectedRoute>} />
        <Route path="/reports/aged-receivables" element={<ProtectedRoute permission="reports.view"><AgedReceivables /></ProtectedRoute>} />
        <Route path="/reports/aged-payables" element={<ProtectedRoute permission="reports.view"><AgedPayables /></ProtectedRoute>} />
        <Route path="/reports/projects" element={<ProtectedRoute feature="project_deals" permission="reports.view"><ProjectReport /></ProtectedRoute>} />

        <Route path="/companies" element={<ProtectedRoute permission="users.manage"><Companies /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute permission="users.manage"><Users /></ProtectedRoute>} />
      </Routes>
    </>
  );
}
