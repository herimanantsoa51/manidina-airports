import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchAirportsForMap } from '../lib/api';
import type { AirportLight, MapBounds, MapFilters } from '../types/airport';
import { getErrorMessage } from '../lib/api';

interface UseAirportsOptions {
  initialFilters?: MapFilters;
  autoLoad?: boolean;
}

interface UseAirportsReturn {
  airports: AirportLight[];
  loading: boolean;
  error: string | null;
  filters: MapFilters;
  setFilters: (filters: Partial<MapFilters>) => void;
  loadAirports: (bounds?: MapBounds) => Promise<void>;
  loadAirportsDebounced: (bounds?: MapBounds, delay?: number) => void;
  clearAirports: () => void;
  count: number;
}

const DEFAULT_FILTERS: MapFilters = {
  types:null ,
  country: null,
};

export const useAirports = (
  options: UseAirportsOptions = {}
): UseAirportsReturn => {
  const { 
    initialFilters = DEFAULT_FILTERS, 
    autoLoad = false 
  } = options;

  const [airports, setAirports] = useState<AirportLight[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<MapFilters>(initialFilters);
  
  // Pour éviter les appels multiples simultanés
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastBoundsRef = useRef<MapBounds | null>(null);

  const loadAirports = useCallback(async (bounds?: MapBounds): Promise<void> => {
    // Éviter les rechargements inutiles avec les mêmes bounds
    if (bounds && lastBoundsRef.current) {
      const isSameBounds = 
        Math.abs(bounds.north - lastBoundsRef.current.north) < 0.001 &&
        Math.abs(bounds.south - lastBoundsRef.current.south) < 0.001 &&
        Math.abs(bounds.east - lastBoundsRef.current.east) < 0.001 &&
        Math.abs(bounds.west - lastBoundsRef.current.west) < 0.001;
      
      if (isSameBounds && !loading) {
        console.log(' Skipping load: same bounds');
        return;
      }
    }

    // Annuler la requête précédente si elle existe
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    setLoading(true);
    setError(null);

    // Sauvegarder les bounds actuelles
    if (bounds) {
      lastBoundsRef.current = bounds;
    }

    try {
      // Calculer une limite adaptative basée sur la taille de la vue
      let limit = 10000;
      if (bounds) {
        const latDiff = bounds.north - bounds.south;
        const lonDiff = bounds.east - bounds.west;
        const viewSize = latDiff * lonDiff;
        
        // Plus la vue est large, moins on charge de données
        if (viewSize > 10000) limit = 1000;      // Vue monde
        else if (viewSize > 1000) limit = 2500;  // Vue continent
        else if (viewSize > 100) limit = 5000;   // Vue pays
        else if (viewSize > 10) limit = 7500;    // Vue région
        else limit = 10000;                       // Vue locale
        
        console.log(`View size: ${viewSize.toFixed(2)}, Limit: ${limit}`);
      }

      const data = await fetchAirportsForMap({
        types: filters.types || undefined,
        country: filters.country || undefined,
        bounds,
        limit
      });

      // Vérifier si la requête a été annulée
      if (abortControllerRef.current?.signal.aborted) {
        console.log(' Request aborted');
        return;
      }

      console.log(` Loaded ${data.length} airports`);
      setAirports(data);
    } catch (err: unknown) {
      if ((err as any).name !== 'AbortError') {
        const errorMessage = getErrorMessage(err);
        setError(errorMessage);
        console.error(' Error loading airports:', err);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [filters, loading]);

  const loadAirportsDebounced = useCallback((
    bounds?: MapBounds, 
    delay: number = 600
  ): void => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      loadAirports(bounds);
    }, delay);
  }, [loadAirports]);

  const setFilters = useCallback((newFilters: Partial<MapFilters>): void => {
    setFiltersState(prev => ({ ...prev, ...newFilters }));
    // Reset des bounds pour forcer un rechargement
    lastBoundsRef.current = null;
  }, []);

  const clearAirports = useCallback((): void => {
    setAirports([]);
    lastBoundsRef.current = null;
  }, []);

  // Charger automatiquement au montage si autoLoad est true
  useEffect(() => {
    if (autoLoad) {
      loadAirports();
    }
  }, [autoLoad, loadAirports]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    airports,
    loading,
    error,
    filters,
    setFilters,
    loadAirports,
    loadAirportsDebounced,
    clearAirports,
    count: airports.length
  };
};