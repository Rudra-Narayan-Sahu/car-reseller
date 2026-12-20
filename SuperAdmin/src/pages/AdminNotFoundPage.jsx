import { ArrowLeft, LayoutDashboard, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminNotFoundIllustration } from '../components/AdminNotFoundIllustration.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminNotFoundPage() {
  const { isAuthenticated, bootstrapping } = useAuth();
  const navigate = useNavigate();

  const primaryRoute = !bootstrapping && isAuthenticated ? '/dashboard' : '/login';
  const primaryLabel = !bootstrapping && isAuthenticated ? 'Back to Dashboard' : 'Back to Admin Sign In';

  return (
    <div className="relative min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 py-12">
      <div className="absolute top-5 right-5 sm:top-6 sm:right-8">
        <ThemeToggleSwitch />
      </div>

      <div className="flex items-center justify-center gap-3 mb-7">
        <BrandLogo size="lg" />
        <div className="flex flex-col">
          <span className="font-headline text-2xl font-bold tracking-tight text-on-surface leading-tight">
            Mahaveer Motors
          </span>
          <span className="text-xs font-medium text-on-surface-variant">SuperAdmin Portal</span>
        </div>
      </div>

      <main className="w-full max-w-[500px] bg-surface border border-outline rounded-[24px] p-7 sm:p-10 shadow-[0_10px_34px_rgba(25,25,25,0.05)] text-center flex flex-col items-center">
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-bold uppercase tracking-wider">
          404 • Page Not Found
        </span>

        <div className="my-3">
          <AdminNotFoundIllustration />
        </div>

        <h1 className="font-headline text-2xl font-bold text-on-surface tracking-tight">
          Admin page not found
        </h1>
        <p className="mt-2 text-sm text-on-surface-variant max-w-sm leading-relaxed">
          The requested portal route does not exist or may have changed. Return to a valid SuperAdmin destination below.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 w-full">
          <Link
            to={primaryRoute}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover px-6 py-3 text-sm font-semibold text-on-primary shadow-sm transition-colors"
          >
            {!bootstrapping && isAuthenticated ? (
              <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
            ) : (
              <LogIn className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{primaryLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-outline-strong bg-surface hover:bg-surface-container px-5 py-3 text-sm font-semibold text-on-surface transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Go Back</span>
          </button>
        </div>
      </main>
    </div>
  );
}
