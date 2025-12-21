// ============ WaypointSearch.tsx ============
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, MapPin } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

export default function WaypointSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [country, setCountry] = useState('');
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
      
      if (query.trim()) queryParams.append('q', query);
      if (country) queryParams.append('country', country);
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/waypoints?${queryParams}`);
      setResults(response.data.data || response.data.waypoints || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching waypoints:', error);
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
            <button className="btn-secondary btn-sm" onClick={() => { setQuery(''); setCountry(''); }}>
              Clear
            </button>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Waypoint Identifier</label>
              <input
                type="text"
                placeholder="e.g., ABLON, PARIS"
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
              <span className="results-label">waypoints found</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? 'Hide' : 'Show'} Filters
            </button>
          </div>

          <div className="results-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading waypoints...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((waypoint) => (
                <div key={waypoint.id} className="result-card" onClick={() => navigate(`/waypoint/${waypoint.id}`)}>
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">{waypoint.ident}</h3>
                    </div>
                    <div className="result-subtitle">{waypoint.countryName || waypoint.countryCode}</div>
                    <div className="result-meta">
                      <div className="meta-item">
                        <MapPin size={14} />
                        <span className="meta-value">
                          {waypoint.latitude?.toFixed(4)}, {waypoint.longitude?.toFixed(4)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <MapPin size={48} />
                <p className="empty-title">No waypoints found</p>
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