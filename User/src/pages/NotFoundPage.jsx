import { ArrowLeft, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { useSeo } from '../utils/seo.js';

export function NotFoundPage() {
  const navigate = useNavigate();

  useSeo({
    title: '404 Page Not Found | M/S Mahaveer Motors',
    description: 'The requested page could not be found on M/S Mahaveer Motors, Bhubaneswar.',
    canonicalPath: null,
    robots: 'noindex, nofollow',
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-14 sm:py-20">
        <section className="w-full max-w-lg rounded-2xl sm:rounded-3xl bg-white border border-slate-200 px-6 py-10 sm:px-10 sm:py-12 shadow-xs text-center">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#FEF2F2] border border-red-200/80 text-xs font-bold uppercase tracking-wider text-[#E63918]">
            Error 404
          </span>

          <p
            aria-hidden="true"
            className="mt-5 font-display text-6xl sm:text-7xl font-extrabold tracking-tight tabular-nums leading-none text-[#0B2559]"
          >
            4<span className="text-[#E63918]">0</span>4
          </p>

          <div className="w-12 h-1 rounded-full bg-[#E63918] mx-auto mt-5" />

          <h1 className="mt-5 font-display text-xl sm:text-2xl font-bold text-[#0B2559] tracking-tight">
            Page not found
          </h1>
          <p className="mt-2.5 text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
            The page you are looking for doesn&apos;t exist or may have been moved.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E63918] hover:bg-[#C82E11] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Go to Home</span>
            </Link>
            <Link
              to="/cars"
              className="inline-flex items-center justify-center rounded-full bg-[#0B2559] hover:bg-[#06183D] px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Browse Cars
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white hover:border-[#0B2559] px-5 py-2.5 text-sm font-semibold text-[#0B2559] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Go Back</span>
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
