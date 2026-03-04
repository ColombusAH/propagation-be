import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardPage } from './pages/DashboardPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { NotificationSettingsPage } from './pages/NotificationSettingsPage';
import { StoreManagementPage } from './pages/StoreManagementPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { CatalogPage } from './pages/CatalogPage';
import { OrdersPage } from './pages/OrdersPage';
import { ContainerPage } from './pages/ContainerPage';
import { TagMappingPage } from './pages/TagMappingPage';
import ReaderSettingsPage from './pages/ReaderSettingsPage';
import { StoreBIPage } from './pages/StoreBIPage';
import { TagScannerPage } from './pages/TagScannerPage';
import { TagLinkingPage } from './pages/TagLinkingPage';
import { BathSetupPage } from './pages/BathSetupPage';
import { CustomerCartPage } from './pages/CustomerCartPage';
import { ExitGatePage } from './pages/ExitGatePage.tsx';
import TechnicianWizardPage from './pages/TechnicianWizardPage';
import { ReadersManagementPage } from './pages/ReadersManagementPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/transactions" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><TransactionsPage /></ProtectedRoute>} />
      <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
      <Route path="/notification-settings" element={<ProtectedRoute><NotificationSettingsPage /></ProtectedRoute>} />
      <Route path="/stores" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN']}><StoreManagementPage /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN']}><UserManagementPage /></ProtectedRoute>} />
      <Route path="/scan" element={<Navigate to="/customer-cart" replace />} />
      <Route path="/catalog" element={<ProtectedRoute><CatalogPage /></ProtectedRoute>} />
      <Route path="/cart" element={<Navigate to="/customer-cart" replace />} />
      <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
      <Route path="/containers" element={<ProtectedRoute><ContainerPage /></ProtectedRoute>} />
      <Route path="/tag-mapping" element={<ProtectedRoute><TagMappingPage /></ProtectedRoute>} />
      <Route path="/reader-settings" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><ReaderSettingsPage /></ProtectedRoute>} />
      <Route path="/readers" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN']}><ReadersManagementPage /></ProtectedRoute>} />
      <Route path="/technician-wizard" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']}><TechnicianWizardPage /></ProtectedRoute>} />
      <Route path="/store-bi" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><StoreBIPage /></ProtectedRoute>} />
      <Route path="/tag-scanner" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><TagScannerPage /></ProtectedRoute>} />
      <Route path="/tag-linking" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><TagLinkingPage /></ProtectedRoute>} />
      <Route path="/bath-setup" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><BathSetupPage /></ProtectedRoute>} />
      <Route path="/customer-cart" element={<ProtectedRoute><CustomerCartPage /></ProtectedRoute>} />
      <Route path="/exit-gate" element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'NETWORK_ADMIN', 'STORE_MANAGER']}><ExitGatePage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
