import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedAdminRoute() {
  const { isAuthenticated, bootstrapping } = useAuth();
  const location = useLocation();

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center gap-3">
        <BrandLogo size="lg" />
        <p className="text-sm text-on-surface-variant">Verifying admin session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
