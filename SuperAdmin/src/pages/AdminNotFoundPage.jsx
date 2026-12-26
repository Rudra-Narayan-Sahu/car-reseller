import { ArrowLeft, LayoutDashboard, LogIn } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminNotFoundPage() {
  const { isAuthenticated, bootstrapping } = useAuth();
  const navigate = useNavigate();

  const primaryRoute = !bootstrapping && isAuthenticated ? '/dashboard' : '/login';
  const primaryLabel = !bootstrapping && isAuthenticated ? 'Back to Dashboard' : 'Back to Sign In';

  return (
    <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 py-12">
      <div className="flex items-center justify-center gap-3 mb-7">
        <BrandLogo size="lg" />
        <div className="flex flex-col">
          <span className="font-headline text-xl sm:text-2xl font-extrabold tracking-tight text-navy leading-tight">
            M/S MAHAVEER MOTORS
          </span>
          <span className="text-xs font-medium text-on-surface-variant">SuperAdmin Portal</span>
        </div>
      </div>

      <main className="w-full max-w-[460px] bg-surface border border-outline rounded-2xl sm:rounded-3xl px-6 py-10 sm:px-10 sm:py-11 shadow-xs text-center">
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-primary-container border border-primary/15 text-xs font-bold uppercase tracking-wider text-primary">
          Error 404
        </span>

        <p
          aria-hidden="true"
          className="mt-5 font-headline text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums leading-none text-navy"
        >
          4<span className="text-primary">0</span>4
        </p>

        <div className="w-12 h-1 rounded-full bg-primary mx-auto mt-5" />

        <h1 className="mt-5 font-headline text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
          Page not found
        </h1>
        <p className="mt-2.5 text-sm text-on-surface-variant max-w-xs mx-auto leading-relaxed">
          This admin route does not exist or may have been moved.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={primaryRoute}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors"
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
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-strong bg-surface hover:bg-surface-container px-5 py-2.5 text-sm font-semibold text-on-surface transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Go Back</span>
          </button>
        </div>
      </main>
    </div>
  );
}
