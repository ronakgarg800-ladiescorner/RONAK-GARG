import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminAnalytics } from './components/AdminAnalytics';
import { AdminAutomations } from './components/AdminAutomations';
import { AdminDirectories } from './components/AdminDirectories';
import { ProductManagement } from './components/ProductManagement';
import { CategoryManagement } from './components/CategoryManagement';
import { BrandManagement } from './components/BrandManagement';
import { OrderManagement } from './components/OrderManagement';
import { CustomerPortal } from './components/CustomerPortal';
import { BrandPage } from './components/BrandPage';

const ProtectedAdminRoute = ({ children }: { children: React.ReactNode }) => {
  return <AdminLayout>{children}</AdminLayout>;
};

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={
        <ProtectedAdminRoute>
          <AdminDashboard />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/analytics" element={
        <ProtectedAdminRoute>
          <AdminAnalytics />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/automations" element={
        <ProtectedAdminRoute>
          <AdminAutomations />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/directories" element={
        <ProtectedAdminRoute>
          <AdminDirectories />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/products" element={
        <ProtectedAdminRoute>
          <ProductManagement />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/categories" element={
        <ProtectedAdminRoute>
          <CategoryManagement />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/brands" element={
        <ProtectedAdminRoute>
          <BrandManagement />
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/orders" element={
        <ProtectedAdminRoute>
          <OrderManagement />
        </ProtectedAdminRoute>
      } />
      <Route path="/customer" element={<Navigate to="/" replace />} />
      <Route path="/brand/:brandName" element={<BrandPage />} />
      <Route path="/" element={<CustomerPortal />} />
    </Routes>
  );
}
