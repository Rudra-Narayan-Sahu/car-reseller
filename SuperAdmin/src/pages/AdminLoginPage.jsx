import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { ThemeToggleSwitch } from '../components/ThemeToggleSwitch.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AdminLoginPage() {
  const { isAuthenticated, bootstrapping, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';
  const marketplaceUrl = import.meta.env.VITE_USER_APP_URL || 'http://localhost:5173';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);

  if (!bootstrapping && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, keepSignedIn });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-surface-canvas flex flex-col items-center justify-center px-4 py-12">
      <div className="absolute top-5 right-5 sm:top-6 sm:right-8">
        <ThemeToggleSwitch />
      </div>

      <div className="flex items-center justify-center gap-3 mb-7">
        <BrandLogo size="lg" />
        <div className="flex flex-col">
          <h1 className="font-headline text-2xl font-bold tracking-tight text-on-surface leading-tight">
            Mahaveer Motors
          </h1>
          <span className="text-xs font-medium text-on-surface-variant">SuperAdmin Portal</span>
        </div>
      </div>

      <div className="w-full max-w-[460px] bg-surface border border-outline rounded-[24px] p-7 sm:p-10 shadow-[0_10px_34px_rgba(25,25,25,0.05)]">
        {errorMessage && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl bg-error-container px-4 py-3 text-sm text-on-error-container border border-error/15"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-email" className="text-sm font-medium text-on-surface">
              Admin Email
            </label>
            <div className="relative flex items-center">
              <Mail
                className="w-4 h-4 text-on-surface-variant absolute left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Your Email ID"
                className="w-full rounded-full border border-outline-strong bg-surface pl-11 pr-4 py-3 text-[15px] text-on-surface placeholder:text-secondary-text focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-password" className="text-sm font-medium text-on-surface">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock
                className="w-4 h-4 text-on-surface-variant absolute left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-full border border-outline-strong bg-surface pl-11 pr-11 py-3 text-[15px] text-on-surface placeholder:text-secondary-text focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 p-1 rounded-full text-on-surface-variant hover:text-on-surface focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <button
                type="button"
                role="checkbox"
                aria-checked={keepSignedIn}
                onClick={() => setKeepSignedIn((prev) => !prev)}
                className={`w-[18px] h-[18px] rounded-full flex items-center justify-center border transition-colors ${
                  keepSignedIn
                    ? 'bg-primary border-primary text-on-primary'
                    : 'bg-surface border-outline-strong text-transparent'
                }`}
              >
                <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
              </button>
              <span className="text-[13px] text-on-surface-variant">Keep me signed in</span>
            </label>

            {/* <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="text-[13px] font-medium text-primary hover:underline focus:outline-none"
            >
              Forgot password?
            </button> */}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 w-full rounded-full bg-primary hover:bg-primary-hover disabled:opacity-60 text-on-primary font-semibold text-[15px] py-3.5 px-6 inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
          </button>
        </form>
      </div>

      <footer className="mt-7 flex flex-wrap items-center justify-center gap-2 text-[13px] text-on-surface-variant">
        <span>Protected by Mahaveer Motors Admin Security</span>
        <span aria-hidden="true">·</span>
        <a href={marketplaceUrl} className="font-medium text-on-surface hover:text-primary transition-colors">
          Back to Marketplace
        </a>
      </footer>

      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recovery-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-surface border border-outline rounded-2xl max-w-md w-full p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-container text-primary flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label="Close dialog"
                className="p-1 rounded-full text-on-surface-variant hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h2 id="recovery-title" className="text-lg font-semibold text-on-surface">
                Super Admin Password Recovery
              </h2>
              <p className="mt-1.5 text-sm text-on-surface-variant leading-relaxed">
                To prevent unauthorized account resets, Super Admin password recovery is restricted to
                server CLI access. Run the following command inside <code className="font-mono text-xs bg-surface-container px-1.5 py-0.5 rounded">Backend/</code>:
              </p>
              <pre className="mt-3 rounded-xl bg-surface-container border border-outline p-3 text-xs font-mono text-on-surface overflow-x-auto">
                npm run admin:reset-password
              </pre>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
