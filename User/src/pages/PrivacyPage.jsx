import { Footer } from '../components/Footer.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { buildAbsoluteUrl, buildBreadcrumbSchema, useSeo } from '../utils/seo.js';

export function PrivacyPage() {
  useSeo({
    title: 'Privacy & Storefront Security | M/S Mahaveer Motors',
    description:
      'How M/S Mahaveer Motors protects customer inquiry privacy with mobile number masking, local wishlist storage, and zero forced buyer logins.',
    canonicalPath: '/privacy',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        buildBreadcrumbSchema([
          { name: 'Home', url: buildAbsoluteUrl('/') },
          { name: 'Trust & Privacy', url: buildAbsoluteUrl('/privacy') },
        ]),
        {
          '@type': 'WebPage',
          name: 'Privacy & Data Protection — M/S Mahaveer Motors',
          url: buildAbsoluteUrl('/privacy'),
        },
      ],
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      <section className="bg-gradient-to-r from-[#06183D] to-[#0B2559] text-white py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col gap-2">
          {/* <span className="self-start inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FACC15] text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Privacy &amp; Storefront Security
          </span> */}
          <h1 className="font-display text-3xl font-bold tracking-tight">Privacy &amp; Data Protection</h1>
        </div>
      </section>

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 flex-1 flex flex-col gap-4">
        {[
          {
            title: 'Zero Customer Registration or Tracking Cookies',
            body: 'Browsing inventory, viewing photos, and using the Smart Car Advisor require no customer login. The public storefront transmits zero session cookies.',
          },
          {
            title: 'Phone Number Masking on WhatsApp Inquiries',
            body: 'If you optionally enter your phone number in the WhatsApp inquiry form, M/S Mahaveer Motors masks all digits except the last 4 (e.g. ******3210) before storing inquiry analytics.',
          },
          {
            title: 'Browser-Only Saved Shortlist',
            body: 'Bookmarking vehicles via the Wishlist heart stores only numeric car IDs locally inside your browser storage and is never uploaded to external trackers.',
          },
          {
            title: 'Strict Content & Transport Security',
            body: 'External links to WhatsApp and image URLs are scheme-validated before rendering, paired with Content-Security-Policy, X-Frame-Options, and strict rate limiting.',
          },
        ].map((item) => (
          <section key={item.title} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-sm transition-shadow">
            <div className="flex items-center gap-2 mb-1.5">
              {/* <ShieldCheck className="w-4 h-4 text-[#E63918] shrink-0" aria-hidden="true" /> */}
              <h2 className="font-display text-base font-bold text-[#0B2559]">{item.title}</h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
          </section>
        ))}
      </main>

      <Footer />
    </div>
  );
}
