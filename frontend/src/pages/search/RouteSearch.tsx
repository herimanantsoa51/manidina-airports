import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, ChevronRight, ArrowRight, Users, X, Plane, ArrowLeftRight } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

interface RouteFilters {
  sourceCountry?: string;
  destCountry?: string;
  airlineCountry?: string;
  source?: string;
  destination?: string;
  // directOnly?: boolean;
  // minStops?: number;
  // maxStops?: number;
  aircraftId?: number;
  routeType?: string; // 'roundtrip' | 'outbound_only'
}

interface Country {
  isoCode: string;
  name: string;
}

interface Aircraft {
  id: number;
  name: string;
  iataCode?: string;
}

interface Route {
  id: number;
  stops: number;
  codeshare: boolean;
  routeType?: 'roundtrip' | 'outbound_only';
  source?: {
    ident: string;
    name: string;
    country: string;
    city?: string;
  };
  destination?: {
    ident: string;
    name: string;
    country: string;
    city?: string;
  };
  airline?: {
    id: number;
    name: string;
    iataCode?: string;
    country?: string;
  };
  sourceAirportCode?: string;
  destinationAirportCode?: string;
}

export default function RouteSearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RouteFilters>({});
  const [results, setResults] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true); // Commencer en loading
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [countries, setCountries] = useState<Country[]>([]);
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const initialSearchDone = useRef(false);
  const limit = 50;

  // Charger les données initiales
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        await Promise.all([loadCountries(), loadAircraft()]);
        setInitialLoadComplete(true);
      } catch (error) {
        console.error('Error loading initial data:', error);
      }
    };
    
    loadInitialData();
  }, []);

  // Recherche initiale - charger TOUTES les routes dès le début
  useEffect(() => {
    if (!initialLoadComplete || initialSearchDone.current) return;
    
    // Recherche initiale sans filtres
    console.log('Initial search: loading all routes...');
    initialSearchDone.current = true;
    handleSearch();
  }, [initialLoadComplete]);

  // Recherche quand les filtres changent (avec debounce)
  useEffect(() => {
    if (!initialLoadComplete) return;
    
    // Débounce pour éviter les recherches excessives
    const timer = setTimeout(() => {
      console.log('Search triggered by filter change');
      handleSearch();
    }, 500);

    return () => clearTimeout(timer);
  }, [filters, currentPage, initialLoadComplete]);

  const loadCountries = async () => {
    try {
      const data = await fetchCountries({ limit: 300 });
      setCountries(data);
    } catch (error) {
      console.error('Error loading countries:', error);
    }
  };

  const loadAircraft = async () => {
    try {
      const response = await api.get('/aircraft?limit=500');
      setAircraft(response.data.data || response.data);
    } catch (error) {
      console.error('Error loading aircraft:', error);
    }
  };

  const handleSearch = useCallback(async () => {
    setLoading(true);
    
    try {
      const queryParams = new URLSearchParams();
      
      // Toujours ajouter les filtres (même vides)
      if (filters.sourceCountry) queryParams.append('sourceCountry', filters.sourceCountry);
      if (filters.destCountry) queryParams.append('destCountry', filters.destCountry);
      if (filters.airlineCountry) queryParams.append('airlineCountry', filters.airlineCountry);
      if (filters.source) queryParams.append('source', filters.source);
      if (filters.destination) queryParams.append('destination', filters.destination);
      if (filters.aircraftId) queryParams.append('aircraftId', String(filters.aircraftId));
      if (filters.routeType) queryParams.append('routeType', filters.routeType);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      console.log('Searching with params:', Object.fromEntries(queryParams));
      
      const response = await api.get(`/routes?${queryParams}`);
      
      console.log('Search results:', response.data);
      
      setResults(response.data.data || response.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching routes:', error);
      setResults([]);
      setTotalResults(0);
    } finally {
      setLoading(false);
    }
  }, [filters, currentPage, limit]);

  const handleFilterChange = (key: keyof RouteFilters, value: any) => {
    const newFilters = { ...filters };
    
    if (value === '' || value === undefined) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    
    setFilters(newFilters);
    
    // Réinitialiser à la page 1 seulement quand un filtre change
    if (currentPage !== 1) {
      setCurrentPage(1);
    }
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
    // La recherche se déclenchera automatiquement après
  };

  const handleManualSearch = () => {
    setCurrentPage(1);
    handleSearch();
  };

  const handleResultClick = (route: Route) => {
    if (route.source?.ident && route.destination?.ident) {
      navigate(`/route/${route.source.ident}/${route.destination.ident}`);
    }
  };

  const getRouteTypeIcon = (route: Route) => {
    if (route.routeType === 'roundtrip') {
      return <ArrowLeftRight size={14} />;
    } else if (route.routeType === 'outbound_only') {
      return <ArrowRight size={14} />;
    }
    return null;
  };

  const getRouteTypeLabel = (route: Route) => {
    if (route.routeType === 'roundtrip') {
      return 'Round Trip';
    } else if (route.routeType === 'outbound_only') {
      return 'One Way';
    }
    return null;
  };

  // Vérifier si des filtres sont actifs
  const hasActiveFilters = Object.keys(filters).length > 0;

  return (
    <div className="entity-search">
      <div className="search-layout">
        <div className={`filter-sidebar ${showFilters ? 'visible' : ''}`}>
          <div className="filter-header">
            <div className="filter-title">
              <Filter size={18} />
              <span>Filters</span>
            </div>
            <div className="filter-header-actions">
              <button 
                className="btn-secondary btn-sm" 
                onClick={handleClearFilters}
                disabled={!hasActiveFilters}
              >
                Clear
              </button>
              {/* <button 
                className="btn-primary btn-sm" 
                onClick={handleManualSearch}
                disabled={loading}
              >
                {loading ? 'Searching...' : 'Search'}
              </button> */}
            </div>
          </div>

          <div className="filter-sections">
            {/* Airports Specifics */}
            <div className="filter-section">
              <label>Source Airport</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="Code (e.g., LFPG, CDG)"
                  value={filters.source || ''}
                  onChange={(e) => handleFilterChange('source', e.target.value)}
                />
                {filters.source && (
                  <button 
                    className="clear-input"
                    onClick={() => handleFilterChange('source', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-section">
              <label>Destination Airport</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="Code (e.g., KJFK, JFK)"
                  value={filters.destination || ''}
                  onChange={(e) => handleFilterChange('destination', e.target.value)}
                />
                {filters.destination && (
                  <button 
                    className="clear-input"
                    onClick={() => handleFilterChange('destination', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Countries */}
            <div className="filter-section">
              <label>Source Country</label>
              <select
                value={filters.sourceCountry || ''}
                onChange={(e) => handleFilterChange('sourceCountry', e.target.value)}
              >
                <option value="">All Countries</option>
                {countries.map(c => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Destination Country</label>
              <select
                value={filters.destCountry || ''}
                onChange={(e) => handleFilterChange('destCountry', e.target.value)}
              >
                <option value="">All Countries</option>
                {countries.map(c => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Airline Country</label>
              <select
                value={filters.airlineCountry || ''}
                onChange={(e) => handleFilterChange('airlineCountry', e.target.value)}
              >
                <option value="">All Countries</option>
                {countries.map(c => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Aircraft Type */}
            <div className="filter-section">
              <label>Aircraft Type</label>
              <select
                value={filters.aircraftId || ''}
                onChange={(e) => handleFilterChange('aircraftId', e.target.value ? Number(e.target.value) : undefined)}
              >
                <option value="">All Aircraft</option>
                {aircraft.map(ac => (
                  <option key={ac.id} value={ac.id}>
                    {ac.name} {ac.iataCode ? `(${ac.iataCode})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Route Type (One-way / Round-trip) */}
            <div className="filter-section">
              <label>Route Direction</label>
              <select
                value={filters.routeType || ''}
                onChange={(e) => handleFilterChange('routeType', e.target.value)}
              >
                <option value="">All Types</option>
                <option value="roundtrip">Round Trip (Both Directions)</option>
                <option value="outbound_only">One Way Only</option>
              </select>
            </div>

            {/* Info sur la recherche automatique */}
            <div className="filter-info">
              <p className="info-text">
                <small>Loading all routes automatically...</small>
              </p>
            </div>
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">routes found</span>
              {totalResults > 0 && (
                <span className="results-page">Page {currentPage} of {Math.ceil(totalResults / limit)}</span>
              )}
              {hasActiveFilters && (
                <span className="active-filters">
                  ({Object.keys(filters).length} active filter{Object.keys(filters).length > 1 ? 's' : ''})
                </span>
              )}
            </div>
            <button
              className="btn-secondary btn-sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              {showFilters ? 'Hide' : 'Show'} Filters
            </button>
          </div>

          <div className="results-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading routes...</p>
              </div>
            ) : results.length > 0 ? (
              <>
                {results.map((route, idx) => (
                  <div
                    key={`${route.id}-${idx}`}
                    className="result-card"
                    onClick={() => handleResultClick(route)}
                  >
                    <div className="result-main">
                      <div className="result-header">
                        <h3 className="result-title">
                          {route.source?.name || route.sourceAirportCode}
                          <ArrowRight size={20} style={{ margin: '0 8px', verticalAlign: 'middle' }} />
                          {route.destination?.name || route.destinationAirportCode}
                        </h3>
                        <div className="result-badges">
                          {route.stops === 0 ? (
                            <span className="badge badge-success">Direct</span>
                          ) : (
                            <span className="badge badge-info">{route.stops} Stop{route.stops > 1 ? 's' : ''}</span>
                          )}
                          {route.codeshare && (
                            <span className="badge badge-secondary">Codeshare</span>
                          )}
                          {route.routeType && (
                            <span className={`badge ${route.routeType === 'roundtrip' ? 'badge-success' : 'badge-info'}`}>
                              {getRouteTypeIcon(route)}
                              <span style={{ marginLeft: '4px' }}>
                                {getRouteTypeLabel(route)}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="result-subtitle">
                        {route.airline?.name || 'Unknown Airline'}
                        {route.airline?.iataCode && (
                          <span className="result-subtitle-sm">
                            ({route.airline.iataCode})
                          </span>
                        )}
                      </div>

                      <div className="result-meta">
                        <div className="meta-item">
                          <Users size={14} />
                          <span className="meta-value">
                            {route.source?.country || '??'} → {route.destination?.country || '??'}
                          </span>
                        </div>
                        {route.source?.city && (
                          <div className="meta-item">
                            <span className="meta-label">From:</span>
                            <span className="meta-value">{route.source.city}</span>
                          </div>
                        )}
                        {route.destination?.city && (
                          <div className="meta-item">
                            <span className="meta-label">To:</span>
                            <span className="meta-value">{route.destination.city}</span>
                          </div>
                        )}
                        {route.airline?.country && (
                          <div className="meta-item">
                            <Plane size={14} />
                            <span className="meta-value">{route.airline.country}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <ChevronRight className="result-arrow" size={20} />
                  </div>
                ))}
              </>
            ) : (
              <div className="empty-state">
                <Filter size={48} />
                <p className="empty-title">No routes found</p>
                <p className="empty-hint">
                  {hasActiveFilters 
                    ? "Try adjusting your filters or clear them to see all routes." 
                    : "Unable to load routes. Please try again."
                  }
                </p>
              </div>
            )}
          </div>

          {totalResults > limit && (
            <div className="pagination">
              <button
                className="btn-secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {currentPage} of {Math.ceil(totalResults / limit)}
              </span>
              <button
                className="btn-secondary"
                disabled={currentPage >= Math.ceil(totalResults / limit)}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}