import { useState, useEffect, useCallback } from 'react';
import { originCountries } from '../quiz/wineFacts';

const CACHE_KEY = 'wineDataCache';
const PRONUNCIATION_CACHE_KEY = 'pronunciationCache';

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validWine(wine) {
  if (!hasText(wine?.name) || !hasText(wine.origin) || !originCountries(wine).length) return false;
  // Earlier cached entries only contained a name and an origin.
  if (wine.kind === undefined && !wine.example && !wine.askRegion && !wine.description) return true;
  return ['grape', 'wine', 'blend', 'style'].includes(wine.kind) &&
    (wine.variety === undefined || hasText(wine.variety)) &&
    hasText(wine.description) && hasText(wine.example?.region) && hasText(wine.example?.country) &&
    (wine.askRegion === undefined || typeof wine.askRegion === 'boolean');
}

function distinctLabels(items, field) {
  const labels = items.map(item => item[field].trim().normalize().toLowerCase());
  return new Set(labels).size === labels.length;
}

function validCatalog(catalog) {
  const styles = catalog?.styles;
  if (!Array.isArray(styles) || !styles.length) return false;
  if (!styles.every(style =>
    hasText(style?.id) && hasText(style.name) && hasText(style.description) &&
    Array.isArray(style.wines) && style.wines.length && style.wines.every(validWine)
  )) return false;

  // Duplicate labels can put two indistinguishable choices on opposite
  // sides of the answer key. Keep the last usable library in that case.
  return distinctLabels(styles, 'id') && distinctLabels(styles, 'name') &&
    distinctLabels(styles, 'description') && distinctLabels(styles.flatMap(style => style.wines), 'name');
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
    const countries = wineData.styles.flatMap(style => style.wines.flatMap(originCountries));
    return [...new Set(countries)].sort();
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
