// ============ AirlineSearch.tsx ============
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Building } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

export default function AirlineSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
  const [activeOnly, setActiveOnly] = useState<boolean | null>(null);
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
      
      if (query.trim()) {
        const searchResponse = await api.get(`/airlines/search?q=${encodeURIComponent(query)}&limit=${limit}`);
        setResults(searchResponse.data.results || searchResponse.data || []);
        setTotalResults((searchResponse.data.results || searchResponse.data || []).length);
      } else {
        if (country) queryParams.append('country', country);
        if (activeOnly !== null) queryParams.append('active', String(activeOnly));
        queryParams.append('limit', String(limit));
        queryParams.append('offset', String((currentPage - 1) * limit));

        const response = await api.get(`/airlines?${queryParams}`);
        setResults(response.data.data || response.data || []);
        setTotalResults(response.data.total || 0);
      }
    } catch (error) {
      console.error('Error searching airlines:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleSearch();
  }, [currentPage]);

  return (
    <div className="entity-search">
      <div className="search-layout">
        <div className={`filter-sidebar ${showFilters ? 'visible' : ''}`}>
          <div className="filter-header">
            <div className="filter-title">
              <Filter size={18} />
              <span>Filters</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={() => { setQuery(''); setCountry(''); setActiveOnly(null); }}>
              Clear
            </button>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Airline Name or Code</label>
              <input
                type="text"
                placeholder="e.g., Air France, AF, AFR"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            <div className="filter-section">
              <label>Country</label>
              <select value={country} onChange={(e) => setCountry(e.target.value)}>
                <option value="">All Countries</option>
                {countries.map(c => (
                  <option key={c.isoCode} value={c.isoCode}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Status</label>
              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input type="radio" name="active" checked={activeOnly === true} onChange={() => setActiveOnly(true)} />
                  Active Airlines Only
                </label>
                <label className="checkbox-label">
                  <input type="radio" name="active" checked={activeOnly === false} onChange={() => setActiveOnly(false)} />
                  Inactive Airlines
                </label>
                <label className="checkbox-label">
                  <input type="radio" name="active" checked={activeOnly === null} onChange={() => setActiveOnly(null)} />
                  All
                </label>
              </div>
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
              <span className="results-label">airlines found</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? 'Hide' : 'Show'} Filters
            </button>
          </div>

          <div className="results-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading airlines...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((airline) => (
                <div key={airline.id} className="result-card" onClick={() => navigate(`/airline/${airline.id}`)}>
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">{airline.name}</h3>
                      <div className="result-badges">
                        {airline.active ? (
                          <span className="badge badge-success">Active</span>
                        ) : (
                          <span className="badge badge-error">Inactive</span>
                        )}
                      </div>
                    </div>
                    <div className="result-subtitle">
                      {airline.iataCode && `${airline.iataCode}`}
                      {airline.icaoCode && ` • ${airline.icaoCode}`}
                      {airline.callsign && ` • ${airline.callsign}`}
                    </div>
                    <div className="result-meta">
                      {airline.country && (
                        <div className="meta-item">
                          <Building size={14} />
                          <span className="meta-value">{airline.country}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <Building size={48} />
                <p className="empty-title">No airlines found</p>
                <p className="empty-hint">Try adjusting your search criteria</p>
              </div>
            )}
          </div>

          {totalResults > limit && (
            <div className="pagination">
              <button className="btn-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                Previous
              </button>
              <span className="pagination-info">Page {currentPage} of {Math.ceil(totalResults / limit)}</span>
              <button className="btn-secondary" disabled={currentPage >= Math.ceil(totalResults / limit)} onClick={() => setCurrentPage(p => p + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
