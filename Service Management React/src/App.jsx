import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import JobCardsPage from './pages/JobCardsPage';
import JobCardDetailPage from './pages/JobCardDetailPage';
import { MachineWorkOrderDetailPage, MachineWorkOrderReportsPage, MachineWorkOrdersPage } from './pages/MachineWorkOrdersPage';
import WorkshopMachinesPage from './pages/WorkshopMachinesPage';
import {
  BookServicePage,
  MechanicAvailabilityPage,
  MechanicTimerWatchPage,
  MechanicWorkDetailsPage,
  PmSchedulerPage,
  VehicleServiceHistoryPage,
} from './pages/PmAndBookingPages';
import {
  GrnPage,
  InwardItemsPage,
  PaymentRegisterPage,
  PurchaseInvoicesPage,
  PurchaseOrderItemsPage,
  PurchaseOrdersPage,
} from './pages/ProcurementPages';
import {
  CurrentStockPage,
  OpeningStocksPage,
  PartRequestsPage,
  PartReturnsPage,
  ScrapMastersPage,
  StockAdjustmentsPage,
  StockTransactionsPage,
} from './pages/InventoryPages';
import ReportsPage from './pages/ReportsPage';
import { AuditLogsPage, CompanySettingsPage, RolesPage, UsersPage } from './pages/AdministrationPages';
import { CostMasterPage, MasterCrudPage, MechanicPmWorkMasterPage } from './pages/MasterPages';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-5 text-center text-muted">Loading portal...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />

      {/* Vehicles */}
      <Route path="/vehicles" element={<Protected><MasterCrudPage masterKey="vehicles" /></Protected>} />
      <Route path="/vehicles/:id" element={<Protected><MasterCrudPage masterKey="vehicles" /></Protected>} />
      <Route path="/non-connected-vehicles" element={<Protected><MasterCrudPage masterKey="non-connected-vehicles" /></Protected>} />

      {/* Service & Maintenance */}
      <Route path="/pm-schedulers" element={<Protected><PmSchedulerPage /></Protected>} />
      <Route path="/book-services" element={<Protected><BookServicePage /></Protected>} />
      <Route path="/job-cards" element={<Protected><JobCardsPage /></Protected>} />
      <Route path="/job-cards/create" element={<Protected><JobCardDetailPage /></Protected>} />
      <Route path="/job-cards/:id/edit" element={<Protected><JobCardDetailPage /></Protected>} />
      <Route path="/job-cards/:id" element={<Protected><JobCardDetailPage /></Protected>} />
      <Route path="/vehicle-service-history" element={<Protected><VehicleServiceHistoryPage /></Protected>} />
      <Route path="/machine-work-orders" element={<Protected><MachineWorkOrdersPage /></Protected>} />
      <Route path="/machine-work-orders/reports" element={<Protected><MachineWorkOrderReportsPage /></Protected>} />
      <Route path="/machine-work-orders/:id" element={<Protected><MachineWorkOrderDetailPage /></Protected>} />
      <Route path="/machine-maintenance-records" element={<Protected><MasterCrudPage masterKey="machine-maintenance-records" /></Protected>} />
      <Route path="/mechanic-work-details" element={<Protected><MechanicWorkDetailsPage /></Protected>} />
      <Route path="/mechanic-availability" element={<Protected><MechanicAvailabilityPage /></Protected>} />
      <Route path="/mechanic-timer-watch" element={<Protected><MechanicTimerWatchPage /></Protected>} />

      {/* Procurement */}
      <Route path="/purchase-orders" element={<Protected><PurchaseOrdersPage /></Protected>} />
      <Route path="/purchase-order-items" element={<Protected><PurchaseOrderItemsPage /></Protected>} />
      <Route path="/grn" element={<Protected><GrnPage /></Protected>} />
      <Route path="/inward-items" element={<Protected><InwardItemsPage /></Protected>} />
      <Route path="/purchase-invoices" element={<Protected><PurchaseInvoicesPage /></Protected>} />
      <Route path="/payments" element={<Protected><PaymentRegisterPage /></Protected>} />

      {/* Inventory & Store */}
      <Route path="/current-stocks" element={<Protected><CurrentStockPage /></Protected>} />
      <Route path="/stock-transactions" element={<Protected><StockTransactionsPage /></Protected>} />
      <Route path="/stock-adjustments" element={<Protected><StockAdjustmentsPage /></Protected>} />
      <Route path="/opening-stocks" element={<Protected><OpeningStocksPage /></Protected>} />
      <Route path="/part-requests" element={<Protected><PartRequestsPage /></Protected>} />
      <Route path="/part-returns" element={<Protected><PartReturnsPage /></Protected>} />
      <Route path="/scrap-masters" element={<Protected><ScrapMastersPage /></Protected>} />

      {/* Masters */}
      <Route path="/make-masters" element={<Protected><MasterCrudPage masterKey="make-masters" /></Protected>} />
      <Route path="/model-masters" element={<Protected><MasterCrudPage masterKey="model-masters" /></Protected>} />
      <Route path="/mechanic-masters" element={<Protected><MasterCrudPage masterKey="mechanic-masters" /></Protected>} />
      <Route path="/mechanic-skill-masters" element={<Protected><MasterCrudPage masterKey="mechanic-skill-masters" /></Protected>} />
      <Route path="/workshop-machines" element={<Protected><WorkshopMachinesPage /></Protected>} />
      <Route path="/categories" element={<Protected><MasterCrudPage masterKey="categories" /></Protected>} />
      <Route path="/store-locations" element={<Protected><MasterCrudPage masterKey="store-locations" /></Protected>} />
      <Route path="/labour-task-masters" element={<Protected><MasterCrudPage masterKey="labour-task-masters" /></Protected>} />
      <Route path="/checklist-masters" element={<Protected><MasterCrudPage masterKey="checklist-masters" /></Protected>} />
      <Route path="/cost-masters" element={<Protected><CostMasterPage /></Protected>} />
      <Route path="/pm-level-masters" element={<Protected><MasterCrudPage masterKey="pm-level-masters" /></Protected>} />
      <Route path="/pm-parts-kit-masters" element={<Protected><MasterCrudPage masterKey="pm-parts-kit-masters" /></Protected>} />
      <Route path="/preventive-maintenance-plans" element={<Protected><MasterCrudPage masterKey="preventive-maintenance-plans" /></Protected>} />
      <Route path="/mechanic-pm-work-masters" element={<Protected><MechanicPmWorkMasterPage /></Protected>} />
      <Route path="/vendor-masters" element={<Protected><MasterCrudPage masterKey="vendor-masters" /></Protected>} />
      <Route path="/item-masters" element={<Protected><MasterCrudPage masterKey="item-masters" /></Protected>} />
      <Route path="/item-masters/:id" element={<Protected><MasterCrudPage masterKey="item-masters" /></Protected>} />

      {/* Reports */}
      <Route path="/reports/vehicle-service" element={<Protected><ReportsPage reportKey="vehicle-service" /></Protected>} />
      <Route path="/reports/parts-history" element={<Protected><ReportsPage reportKey="parts-history" /></Protected>} />
      <Route path="/reports/mechanic-monthly" element={<Protected><ReportsPage reportKey="mechanic-monthly" /></Protected>} />
      <Route path="/reports/inventory" element={<Protected><ReportsPage reportKey="inventory" /></Protected>} />
      <Route path="/reports/inward-grn" element={<Protected><ReportsPage reportKey="inward-grn" /></Protected>} />
      <Route path="/reports/issuance" element={<Protected><ReportsPage reportKey="issuance" /></Protected>} />
      <Route path="/reports/workshop-consumables" element={<Protected><ReportsPage reportKey="workshop-consumables" /></Protected>} />
      <Route path="/reports/profit-loss" element={<Protected><ReportsPage reportKey="profit-loss" /></Protected>} />

      {/* Administration & Settings */}
      <Route path="/users" element={<Protected><UsersPage /></Protected>} />
      <Route path="/roles" element={<Protected><RolesPage /></Protected>} />
      <Route path="/audit-logs" element={<Protected><AuditLogsPage /></Protected>} />
      <Route path="/company-settings" element={<Protected><CompanySettingsPage /></Protected>} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
