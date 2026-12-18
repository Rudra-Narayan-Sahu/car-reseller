import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loadWishlistIds, saveWishlistIds } from '../utils/security.js';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const [savedIds, setSavedIds] = useState(loadWishlistIds);

  useEffect(() => {
    saveWishlistIds(savedIds);
  }, [savedIds]);

  const isSaved = useCallback((carId) => savedIds.includes(Number(carId)), [savedIds]);

  const toggleSaved = useCallback((carId) => {
    const id = Number(carId);
    if (!Number.isInteger(id) || id <= 0) return;
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  const clearSaved = useCallback(() => {
    setSavedIds([]);
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        savedIds,
        savedCount: savedIds.length,
        isSaved,
        toggleSaved,
        clearSaved,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
