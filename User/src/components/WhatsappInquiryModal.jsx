import { AlertCircle, ExternalLink, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { userApi } from '../api/userApi.js';
import { formatINR } from '../utils/formatters.js';
import { getSafeWhatsappUrl } from '../utils/security.js';

export function WhatsappInquiryModal({ car, onClose }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const lastSubmitAt = useRef(0);

  useEffect(() => {
    setError('');
    setWhatsappLink('');
  }, [car?.id]);

  useEffect(() => {
    if (!car) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [car, onClose]);

  if (!car || typeof document === 'undefined') return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const now = Date.now();
    if (now - lastSubmitAt.current < 2000) return;
    lastSubmitAt.current = now;

    setError('');
    setSubmitting(true);
    try {
      const res = await userApi.createWhatsappInquiry({
        car_id: car.id,
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        note: note.trim() || undefined,
        website: websiteHoneypot,
      });

      const safeUrl = getSafeWhatsappUrl(res.data?.whatsappUrl);
      if (!safeUrl) {
        throw new Error('Invalid WhatsApp redirect URL returned by server.');
      }

      setWhatsappLink(safeUrl);
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err?.message || 'Unable to start WhatsApp inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-4 animate-modal-backdrop"
    >
      <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 animate-modal-panel">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <MessageCircle className="w-3 h-3" aria-hidden="true" />
              M/S Mahaveer Motors Concierge
            </span>
            <h2 id="wa-modal-title" className="font-display text-lg font-bold text-[#0B2559] mt-1.5 leading-snug">
              Enquire on WhatsApp
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
              {car.name} · {formatINR(car.sellingPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry dialog"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {whatsappLink ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col gap-3 text-center">
            <p className="text-sm font-bold text-emerald-900">Your prefilled WhatsApp inquiry is ready</p>
            <p className="text-xs text-emerald-700">
              If WhatsApp didn&apos;t open automatically, click below to continue securely.
            </p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] py-2.5 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>Open WhatsApp Chat</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {/* Hidden honeypot field against automated spam */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={websiteHoneypot}
              onChange={(e) => setWebsiteHoneypot(e.target.value)}
              className="hidden"
            />

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Your Name (Optional)
              <input
                id="modal-customer-name"
                name="customer_name"
                type="text"
                maxLength={100}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rohan Sharma"
                className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Mobile Number (Optional)
              <input
                id="modal-customer-phone"
                name="customer_phone"
                type="tel"
                maxLength={20}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. +91 98XXXXXXXX"
                className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors tabular-nums"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-700">
              Message Note (Optional)
              <textarea
                id="modal-inquiry-note"
                name="note"
                rows={2}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Preferred time for inspection or test drive..."
                className="rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#0B2559] focus:ring-2 focus:ring-[#0B2559]/10 transition-colors"
              />
            </label>

            <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              Phone numbers are masked before logging; no account needed.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 min-h-[44px] py-2.5 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Preparing Chat...' : 'Continue to WhatsApp'}</span>
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
