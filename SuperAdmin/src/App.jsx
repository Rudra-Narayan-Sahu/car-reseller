import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { AdminCarsPage } from './pages/AdminCarsPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { AdminDiscountsPage } from './pages/AdminDiscountsPage.jsx';
import { AdminInquiriesPage } from './pages/AdminInquiriesPage.jsx';
import { AdminLoginPage } from './pages/AdminLoginPage.jsx';
import { AdminLogsPage } from './pages/AdminLogsPage.jsx';
import { AdminNotFoundPage } from './pages/AdminNotFoundPage.jsx';
import { AdminSettingsPage } from './pages/AdminSettingsPage.jsx';
import { AdminShowroomQueriesPage } from './pages/AdminShowroomQueriesPage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<AdminLoginPage />} />
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />

          <Route element={<ProtectedAdminRoute />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<AdminDashboardPage />} />
            <Route path="/cars" element={<AdminCarsPage />} />
            <Route path="/discounts" element={<AdminDiscountsPage />} />
            <Route path="/showroom-queries" element={<AdminShowroomQueriesPage />} />
            <Route path="/inquiries" element={<AdminInquiriesPage />} />
            <Route path="/logs" element={<AdminLogsPage />} />
            <Route path="/settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<AdminNotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
