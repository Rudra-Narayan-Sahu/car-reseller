import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CompareTrayModal } from './components/CompareTrayModal.jsx';
import { FloatingWhatsappButton } from './components/FloatingWhatsappButton.jsx';
import { WhatsappInquiryModal } from './components/WhatsappInquiryModal.jsx';
import { CompareProvider } from './context/CompareContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { CarDetailPage } from './pages/CarDetailPage.jsx';
import { CatalogPage } from './pages/CatalogPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { PrivacyPage } from './pages/PrivacyPage.jsx';

export function App() {
  const [compareWhatsappCar, setCompareWhatsappCar] = useState(null);

  return (
    <WishlistProvider>
      <CompareProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/cars" element={<CatalogPage />} />
            <Route path="/cars/:carIdOrSlug" element={<CarDetailPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <CompareTrayModal onWhatsappClick={setCompareWhatsappCar} />
          <WhatsappInquiryModal car={compareWhatsappCar} onClose={() => setCompareWhatsappCar(null)} />
          <FloatingWhatsappButton />
        </BrowserRouter>
      </CompareProvider>
    </WishlistProvider>
  );
}

export default App;
