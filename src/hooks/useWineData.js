import { useState, useEffect, useCallback } from 'react';

const CACHE_KEY = 'wineDataCache';
const PRONUNCIATION_CACHE_KEY = 'pronunciationCache';

function validCatalog(catalog) {
  return Array.isArray(catalog?.styles) && catalog.styles.length > 0 &&
    catalog.styles.every(style =>
      typeof style?.id === 'string' && typeof style.name === 'string' &&
      typeof style.description === 'string' && Array.isArray(style.wines) &&
      style.wines.every(wine => typeof wine?.name === 'string' && typeof wine.origin === 'string')
    );
}

function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    // A damaged cache must not prevent a fresh download.
    return null;
  }
}

export function useWineData() {
  const [wineData, setWineData] = useState(() => {
    const cached = readCache(CACHE_KEY);
    return validCatalog(cached) ? cached : null;
  });
  const [pronunciations, setPronunciations] = useState(
    () => readCache(PRONUNCIATION_CACHE_KEY)?.pronunciations ?? null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const [winesResponse, pronunciationsResponse] = await Promise.all([
        fetch('/data/wines.json', { signal }),
        fetch('/data/pronunciations.json', { signal })
      ]);
      if (!winesResponse.ok || !pronunciationsResponse.ok) {
        throw new Error('Failed to fetch wine data');
      }
      const wines = await winesResponse.json();
      const pronunciationData = await pronunciationsResponse.json();
      if (!validCatalog(wines) || !pronunciationData?.pronunciations) {
        throw new Error('Incomplete wine data');
      }
      if (signal?.aborted) return;

      setWineData(wines);
      setPronunciations(pronunciationData.pronunciations);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(wines));
        localStorage.setItem(PRONUNCIATION_CACHE_KEY, JSON.stringify(pronunciationData));
      } catch {
        // Use the fresh library in memory even when the device cache is full.
      }
    } catch {
      if (!signal?.aborted) setError('Check your connection and try again.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  // Get all wines as a flat array
  const getAllWines = useCallback(() => {
    if (!wineData) return [];
    return wineData.styles.flatMap(style =>
      style.wines.map(wine => ({
        ...wine,
        styleId: style.id,
        styleName: style.name,
        styleColor: style.color,
        styleDescription: style.description
      }))
    );
  }, [wineData]);

  // Get wines by style
  const getWinesByStyle = useCallback((styleId) => {
    if (!wineData) return [];
    const style = wineData.styles.find(s => s.id === styleId);
    return style ? style.wines : [];
  }, [wineData]);

  // Get style by ID
  const getStyle = useCallback((styleId) => {
    if (!wineData) return null;
    return wineData.styles.find(s => s.id === styleId);
  }, [wineData]);

  // Get all styles
  const getAllStyles = useCallback(() => {
    if (!wineData) return [];
    return wineData.styles;
  }, [wineData]);

  // Get pronunciation for a wine
  const getPronunciation = useCallback((wineName) => {
    if (!pronunciations) return null;
    return pronunciations[wineName]?.simple || null;
  }, [pronunciations]);

  // Get all unique origins
  const getAllOrigins = useCallback(() => {
    if (!wineData) return [];
    const origins = new Set();
    wineData.styles.forEach(style => {
      style.wines.forEach(wine => {
        // Handle multi-origin wines like "France/Italy"
        wine.origin.split('/').forEach(o => origins.add(o.trim()));
      });
    });
    return Array.from(origins).sort();
  }, [wineData]);

  return {
    wineData,
    pronunciations,
    loading,
    error,
    lastUpdated: wineData?.lastUpdated,
    refresh: () => fetchData(),
    getAllWines,
    getWinesByStyle,
    getStyle,
    getAllStyles,
    getPronunciation,
    getAllOrigins
  };
}
