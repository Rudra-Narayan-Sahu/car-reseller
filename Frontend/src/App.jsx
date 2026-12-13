import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AdminCarsPage } from './pages/AdminCarsPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { AdminInquiriesPage } from './pages/AdminInquiriesPage.jsx';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminSettingsPage } from './pages/AdminSettingsPage.jsx';
import { MarketplacePlaceholderPage } from './pages/MarketplacePlaceholderPage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<MarketplacePlaceholderPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />

          <Route element={<ProtectedAdminRoute />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/cars" element={<AdminCarsPage />} />
            <Route path="/admin/inquiries" element={<AdminInquiriesPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/admin/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
