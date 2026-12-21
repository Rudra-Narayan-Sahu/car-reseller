import { MessageCircle } from 'lucide-react';
import { getCommonWhatsappHref } from '../config/showroom.js';

export function FloatingWhatsappButton() {
  const whatsappHref = getCommonWhatsappHref();
  if (!whatsappHref) return null;

  return (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp with M/S Mahaveer Motors"
      className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-40 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white w-12 h-12 sm:w-auto sm:h-auto sm:px-5 sm:py-3 shadow-xl hover:shadow-2xl transition-all font-bold text-sm"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">Chat on WhatsApp</span>
    </a>
  );
}
