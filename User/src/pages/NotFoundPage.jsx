import { ArrowLeft, Car, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { NotFoundFaceIllustration } from '../components/NotFoundFaceIllustration.jsx';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <section className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 p-7 sm:p-12 shadow-sm text-center flex flex-col items-center">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#FEF2F2] border border-red-200 text-xs font-extrabold uppercase tracking-wider text-[#E63918]">
            Error 404 • Page Not Found
          </span>

          <div className="my-4">
            <NotFoundFaceIllustration />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2559] tracking-tight">
            Oops! That page isn&apos;t in our showroom
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600 max-w-md leading-relaxed">
            The route you entered does not exist or may have been moved. Let&apos;s get you back to our certified pre-owned inventory.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#E63918] hover:bg-[#C82E11] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Go Back Home</span>
            </Link>
            <Link
              to="/cars"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B2559] hover:bg-[#06183D] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors"
            >
              <Car className="w-4 h-4" aria-hidden="true" />
              <span>Browse Used Cars</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:border-[#0B2559] px-5 py-3 text-sm font-bold text-[#0B2559] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous Page</span>
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
