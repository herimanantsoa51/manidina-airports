import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Plane, MapPin} from 'lucide-react';
import api, { fetchCountries, fetchRegions } from '../../lib/api';

interface AirportFilters {
  type?: string;
  continent?: string;
  country?: string;
  region?: string;
  scheduled?: boolean | null;
  minElevation?: number;
  maxElevation?: number;
  minRunways?: number;
  maxRunways?: number;
  minRunwayLength?: number;
  maxRunwayLength?: number;
  minDestinations?: number;
  maxDestinations?: number;
  query?: string;
}

export default function AirportSearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<AirportFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [countries, setCountries] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const initialLoadDone = useRef(false);
  const limit = 50;

  const airportTypes = [
    { value: 'large_airport', label: 'Large Airport' },
    { value: 'medium_airport', label: 'Medium Airport' },
    { value: 'small_airport', label: 'Small Airport' },
    { value: 'heliport', label: 'Heliport' },
    { value: 'seaplane_base', label: 'Seaplane Base' },
    { value: 'balloonport', label: 'Balloonport' },
    { value: 'closed', label: 'Closed Airport' }
  ];

  const continents = [
    { value: 'AF', label: 'Africa' },
    { value: 'AN', label: 'Antarctica' },
    { value: 'AS', label: 'Asia' },
    { value: 'EU', label: 'Europe' },
    { value: 'NA', label: 'North America' },
    { value: 'OC', label: 'Oceania' },
    { value: 'SA', label: 'South America' }
  ];

  useEffect(() => {
    loadCountries();
  }, []);

  useEffect(() => {
    if (filters.country) {
      loadRegions(filters.country);
    } else {
      setRegions([]);
    }
  }, [filters.country]);

  // Recherche initiale - charger TOUS les aéroports au début
  useEffect(() => {
    if (!initialLoadDone.current) {
      initialLoadDone.current = true;
      handleSearch();
    }
  }, []);

  // Recherche quand les filtres changent (avec debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch();
    }, 500);

    return () => clearTimeout(timer);
  }, [filters, currentPage]);

  const loadCountries = async () => {
    try {
      const data = await fetchCountries({ limit: 300 });
      setCountries(data);
    } catch (error) {
      console.error('Error loading countries:', error);
    }
  };

  const loadRegions = async (countryCode: string) => {
    try {
      const data = await fetchRegions(countryCode);
      setRegions(data);
    } catch (error) {
      console.error('Error loading regions:', error);
    }
  };

  const handleSearch = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      // Si recherche textuelle
      if (filters.query) {
        queryParams.append('q', filters.query);
        queryParams.append('limit', String(limit));
        queryParams.append('offset', String((currentPage - 1) * limit));
        const searchResponse = await api.get(`/airports/search?${queryParams}`);
        setResults(searchResponse.data.results || searchResponse.data || []);
        setTotalResults(searchResponse.data.total || (searchResponse.data.results || searchResponse.data || []).length);
        setLoading(false);
        return;
      }
      
      // Filtres normaux
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.continent) queryParams.append('continent', filters.continent);
      if (filters.country) queryParams.append('country', filters.country);
      if (filters.region) queryParams.append('region', filters.region);
      if (filters.scheduled !== null && filters.scheduled !== undefined) {
        queryParams.append('scheduled', String(filters.scheduled));
      }
      if (filters.minElevation) queryParams.append('minElevation', String(filters.minElevation));
      if (filters.maxElevation) queryParams.append('maxElevation', String(filters.maxElevation));
      if (filters.minRunways) queryParams.append('minRunways', String(filters.minRunways));
      if (filters.maxRunways) queryParams.append('maxRunways', String(filters.maxRunways));
      if (filters.minRunwayLength) queryParams.append('minRunwayLength', String(filters.minRunwayLength));
      if (filters.maxRunwayLength) queryParams.append('maxRunwayLength', String(filters.maxRunwayLength));
      if (filters.minDestinations) queryParams.append('minDestinations', String(filters.minDestinations));
      if (filters.maxDestinations) queryParams.append('maxDestinations', String(filters.maxDestinations));
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/airports?${queryParams}`);
      
      setResults(response.data.data || response.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching airports:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [filters, currentPage, limit]);

  const handleFilterChange = (key: keyof AirportFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    // Toujours réinitialiser à la page 1 quand un filtre change
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleResultClick = (airport: any) => {
    navigate(`/airport/${airport.ident}`);
  };

  // Calculer les filtres actifs
  const activeFiltersCount = Object.values(filters).filter(
    value => value !== undefined && value !== null && value !== '' && value !== false
  ).length;

  return (
    <div className="entity-search">
      <div className="search-layout">
        <div className={`filter-sidebar ${showFilters ? 'visible' : ''}`}>
          <div className="filter-header">
            <div className="filter-title">
              <Filter size={18} />
              <span>Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={handleClearFilters}>
              Clear
            </button>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Quick Search</label>
              <input
                type="text"
                placeholder="Airport name, code, city..."
                value={filters.query || ''}
                onChange={(e) => handleFilterChange('query', e.target.value)}
              />
            </div>

            <div className="filter-section">
              <label>Airport Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All Types</option>
                {airportTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Continent</label>
              <select
                value={filters.continent || ''}
                onChange={(e) => handleFilterChange('continent', e.target.value)}
              >
                <option value="">All Continents</option>
                {continents.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Country</label>
              <select
                value={filters.country || ''}
                onChange={(e) => handleFilterChange('country', e.target.value)}
              >
                <option value="">All Countries</option>
                {countries.map(c => (
                  <option key={c.isoCode} value={c.isoCode}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {regions.length > 0 && (
              <div className="filter-section">
                <label>Region</label>
                <select
                  value={filters.region || ''}
                  onChange={(e) => handleFilterChange('region', e.target.value)}
                >
                  <option value="">All Regions</option>
                  {regions.map(r => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="filter-section">
              <label>Elevation (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minElevation || ''}
                  onChange={(e) => handleFilterChange('minElevation', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxElevation || ''}
                  onChange={(e) => handleFilterChange('maxElevation', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            {/* Nouveaux filtres pour les pistes */}
            <div className="filter-section">
              <label>Number of Runways</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minRunways || ''}
                  onChange={(e) => handleFilterChange('minRunways', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxRunways || ''}
                  onChange={(e) => handleFilterChange('maxRunways', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label>Runway Length (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minRunwayLength || ''}
                  onChange={(e) => handleFilterChange('minRunwayLength', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxRunwayLength || ''}
                  onChange={(e) => handleFilterChange('maxRunwayLength', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div className="filter-hint">
                Ex: 2000-5000ft pour les pistes moyennes
              </div>
            </div>

            <div className="filter-section">
              <label>Number of Destinations</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minDestinations || ''}
                  onChange={(e) => handleFilterChange('minDestinations', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxDestinations || ''}
                  onChange={(e) => handleFilterChange('maxDestinations', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            {/* <div className="filter-section">
              <label>Service Type</label>
              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="scheduled"
                    checked={filters.scheduled === true}
                    onChange={() => handleFilterChange('scheduled', true)}
                  />
                  Scheduled Service Only
                </label>
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="scheduled"
                    checked={filters.scheduled === false}
                    onChange={() => handleFilterChange('scheduled', false)}
                  />
                  No Scheduled Service
                </label>
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="scheduled"
                    checked={filters.scheduled === null || filters.scheduled === undefined}
                    onChange={() => handleFilterChange('scheduled', null)}
                  />
                  All
                </label>
              </div>
            </div> */}
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">airports found</span>
              {totalResults > 0 && (
                <span className="results-page">Page {currentPage} of {Math.ceil(totalResults / limit)}</span>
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
                <p>Loading airports...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((airport) => (
                <div
                  key={airport.id}
                  className="result-card"
                  onClick={() => handleResultClick(airport)}
                >
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">{airport.name}</h3>
                      <div className="result-badges">
                        <span className="badge badge-primary">{airport.type}</span>
                        {airport.scheduledService && (
                          <span className="badge badge-success">Scheduled</span>
                        )}
                        {airport.runwayCount && (
                          <span className="badge badge-info">{airport.runwayCount} runways</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      {airport.ident} 
                      {airport.iataCode && ` • ${airport.iataCode}`}
                      {airport.icaoCode && ` • ${airport.icaoCode}`}
                    </div>

                    <div className="result-meta">
                      <div className="meta-item">
                        <MapPin size={14} />
                        <span className="meta-value">
                          {airport.municipality || 'Unknown'}, {airport.isoCountry}
                        </span>
                      </div>
                      {airport.elevationFt && (
                        <div className="meta-item">
                          <Plane size={14} />
                          <span className="meta-label">Elevation:</span>
                          <span className="meta-value">{airport.elevationFt.toLocaleString()} ft</span>
                        </div>
                      )}
                      {airport.runwayCount && (
                        <div className="meta-item">
                          <span className="meta-label">Runways:</span>
                          <span className="meta-value">{airport.runwayCount}</span>
                        </div>
                      )}
                      {airport.longestRunwayLength && (
                        <div className="meta-item">
                          <span className="meta-label">Longest Runway:</span>
                          <span className="meta-value">{airport.longestRunwayLength.toLocaleString()} ft</span>
                        </div>
                      )}
                      {airport.destinationCount && (
                        <div className="meta-item">
                          <span className="meta-label">Destinations:</span>
                          <span className="meta-value">{airport.destinationCount}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <Search size={48} />
                <p className="empty-title">No airports found</p>
                <p className="empty-hint">Try adjusting your search filters</p>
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