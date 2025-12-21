
// ============ AircraftSearch.tsx ============
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Plane } from 'lucide-react';
import api from '../../lib/api';

export default function AircraftSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 50;

  const handleSearch = async () => {
    setLoading(true);
    try {
      let response;
      if (query.trim()) {
        response = await api.get(`/aircraft/search?q=${encodeURIComponent(query)}&limit=${limit}`);
      } else {
        response = await api.get(`/aircraft?limit=${limit}&offset=${(currentPage - 1) * limit}`);
      }
      
      setResults(response.data.results || response.data.data || response.data || []);
      setTotalResults(response.data.total || response.data.count || 0);
    } catch (error) {
      console.error('Error searching aircraft:', error);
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
              <span>Search</span>
            </div>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Aircraft Name or Code</label>
              <input
                type="text"
                placeholder="e.g., Boeing 737, A320, B738"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>

            <button className="btn-primary btn-full" onClick={handleSearch}>
              <Search size={16} />
              Search Aircraft
            </button>
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">aircraft found</span>
            </div>
            <button className="btn-secondary btn-sm" onClick={() => setShowFilters(!showFilters)}>
              {showFilters ? 'Hide' : 'Show'} Search
            </button>
          </div>

          <div className="results-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading aircraft...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((aircraft) => (
                <div key={aircraft.id} className="result-card" onClick={() => navigate(`/aircraft/${aircraft.id}`)}>
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">{aircraft.name}</h3>
                      <div className="result-badges">
                        {aircraft.iataCode && <span className="badge badge-primary">{aircraft.iataCode}</span>}
                        {aircraft.icaoCode && <span className="badge badge-info">{aircraft.icaoCode}</span>}
                      </div>
                    </div>
                    <div className="result-meta">
                      {aircraft.iataCode && (
                        <div className="meta-item">
                          <span className="meta-label">IATA:</span>
                          <span className="meta-value">{aircraft.iataCode}</span>
                        </div>
                      )}
                      {aircraft.icaoCode && (
                        <div className="meta-item">
                          <span className="meta-label">ICAO:</span>
                          <span className="meta-value">{aircraft.icaoCode}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <Plane size={48} />
                <p className="empty-title">No aircraft found</p>
                <p className="empty-hint">Try searching by name or code</p>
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