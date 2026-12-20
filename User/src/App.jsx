import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CompareTrayModal } from './components/CompareTrayModal.jsx';
import { CookieConsentCard } from './components/CookieConsentCard.jsx';
import { FloatingWhatsappButton } from './components/FloatingWhatsappButton.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { CarDetailPage } from './pages/CarDetailPage.jsx';
import { CatalogPage } from './pages/CatalogPage.jsx';
import { FaqPage } from './pages/FaqPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';

export function App() {
  return (
    <WishlistProvider>
      <CompareProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cars" element={<CatalogPage />} />
            <Route path="/cars/:carIdOrSlug" element={<CarDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <CompareTrayModal />
          <CookieConsentCard />
          <FloatingWhatsappButton />
        </BrowserRouter>
      </CompareProvider>
    </WishlistProvider>
  );
}

export default App;
