import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MarketplacePage } from './pages/MarketplacePage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MarketplacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
