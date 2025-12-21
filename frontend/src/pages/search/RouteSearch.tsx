import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, ArrowRight, Users } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

interface RouteFilters {
  sourceCountry?: string;
  destCountry?: string;
  airlineCountry?: string;
  source?: string;
  destination?: string;
  directOnly?: boolean;
  minStops?: number;
  maxStops?: number;
}

export default function RouteSearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RouteFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [countries, setCountries] = useState<any[]>([]);
  const limit = 50;

  useEffect(() => {
    loadCountries();
  }, []);

  useEffect(() => {
    if (Object.keys(filters).length > 0) {
      handleSearch();
    }
  }, [currentPage]);

  const loadCountries = async () => {
    try {
      const data = await fetchCountries({ limit: 300 });
      setCountries(data);
    } catch (error) {
      console.error('Error loading countries:', error);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.sourceCountry) queryParams.append('sourceCountry', filters.sourceCountry);
      if (filters.destCountry) queryParams.append('destCountry', filters.destCountry);
      if (filters.airlineCountry) queryParams.append('airlineCountry', filters.airlineCountry);
      if (filters.source) queryParams.append('source', filters.source);
      if (filters.destination) queryParams.append('destination', filters.destination);
      if (filters.directOnly) queryParams.append('directOnly', 'true');
      if (filters.minStops !== undefined) queryParams.append('minStops', String(filters.minStops));
      if (filters.maxStops !== undefined) queryParams.append('maxStops', String(filters.maxStops));
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/routes?${queryParams}`);
      
      setResults(response.data.data || response.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching routes:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof RouteFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setResults([]);
    setTotalResults(0);
    setCurrentPage(1);
  };

  const handleResultClick = (route: any) => {
    if (route.source?.ident && route.destination?.ident) {
      navigate(`/route/${route.source.ident}/${route.destination.ident}`);
    }
  };

  return (
    <div className="entity-search">
      <div className="search-layout">
        <div className={`filter-sidebar ${showFilters ? 'visible' : ''}`}>
          <div className="filter-header">
            <div className="filter-title">
              <Filter size={18} />
              <span>Filters</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={handleClearFilters}>
              Clear
            </button>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Source Airport</label>
              <input
                type="text"
                placeholder="Airport code (e.g., LFPG)"
                value={filters.source || ''}
                onChange={(e) => handleFilterChange('source', e.target.value)}
              />
            </div>

            <div className="filter-section">
              <label>Destination Airport</label>
              <input
                type="text"
                placeholder="Airport code (e.g., KJFK)"
                value={filters.destination || ''}
                onChange={(e) => handleFilterChange('destination', e.target.value)}
              />
            </div>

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

            <div className="filter-section">
              <label>Number of Stops</label>
              <div className="range-inputs">
                <input
                  type="number"
                  min="0"
                  placeholder="Min"
                  value={filters.minStops !== undefined ? filters.minStops : ''}
                  onChange={(e) => handleFilterChange('minStops', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Max"
                  value={filters.maxStops !== undefined ? filters.maxStops : ''}
                  onChange={(e) => handleFilterChange('maxStops', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.directOnly || false}
                  onChange={(e) => handleFilterChange('directOnly', e.target.checked)}
                />
                Direct Flights Only (0 stops)
              </label>
            </div>

            <button className="btn-primary btn-full" onClick={handleSearch}>
              <Search size={16} />
              Apply Filters
            </button>
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">routes found</span>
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
              results.map((route, idx) => (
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
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      {route.airline?.name || 'Unknown Airline'}
                    </div>

                    <div className="result-meta">
                      <div className="meta-item">
                        <Users size={14} />
                        <span className="meta-value">
                          {route.source?.country || route.sourceAirportCode} → {route.destination?.country || route.destinationAirportCode}
                        </span>
                      </div>
                      {route.airline?.iataCode && (
                        <div className="meta-item">
                          <span className="meta-label">Airline:</span>
                          <span className="meta-value">{route.airline.iataCode}</span>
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
                <p className="empty-title">No routes found</p>
                <p className="empty-hint">Apply filters to search for routes</p>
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