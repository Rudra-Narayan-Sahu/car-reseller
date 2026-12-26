import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CompareTrayModal } from './components/CompareTrayModal.jsx';
import { CookieConsentCard } from './components/CookieConsentCard.jsx';
import { FloatingWhatsappButton } from './components/FloatingWhatsappButton.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { HomePage } from './pages/HomePage.jsx';

const CatalogPage = lazy(() =>
  import('./pages/CatalogPage.jsx').then((m) => ({ default: m.CatalogPage }))
);
const CarDetailPage = lazy(() =>
  import('./pages/CarDetailPage.jsx').then((m) => ({ default: m.CarDetailPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage.jsx').then((m) => ({ default: m.AboutPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage.jsx').then((m) => ({ default: m.FaqPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PrivacyPage.jsx').then((m) => ({ default: m.PrivacyPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage.jsx').then((m) => ({ default: m.NotFoundPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-[#0B2559] text-sm font-semibold">
      Loading M/S Mahaveer Motors...
    </div>
  );
}

export function App() {
  return (
    <WishlistProvider>
      <CompareProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/cars" element={<CatalogPage />} />
              <Route path="/cars/:carIdOrSlug" element={<CarDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <CompareTrayModal />
          <CookieConsentCard />
          <FloatingWhatsappButton />
        </BrowserRouter>
      </CompareProvider>
    </WishlistProvider>
  );
}

export default App;
