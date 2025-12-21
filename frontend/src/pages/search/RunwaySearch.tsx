import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Ruler, Circle } from 'lucide-react';
import api from '../../lib/api';

interface RunwayFilters {
  surface?: string;
  minLength?: number;
  maxLength?: number;
  minWidth?: number;
  maxWidth?: number;
  lighted?: boolean | null;
  closed?: boolean | null;
  airport?: string;
}

export default function RunwaySearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RunwayFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 50;

  const surfaces = [
    'ASP', 'ASPH', 'AST', 'BIT', 'BRI', 'CON', 'CONC', 'CORAL', 
    'DIRT', 'GRE', 'GRASS', 'GRAS', 'GRS', 'GRV', 'GRAVEL', 
    'ICE', 'METAL', 'PEM', 'SAND', 'SNOW', 'TURF', 'WATER', 'WOOD'
  ];

  useEffect(() => {
    handleSearch();
  }, [currentPage]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.surface) queryParams.append('surface', filters.surface);
      if (filters.minLength) queryParams.append('minLength', String(filters.minLength));
      if (filters.maxLength) queryParams.append('maxLength', String(filters.maxLength));
      if (filters.minWidth) queryParams.append('minWidth', String(filters.minWidth));
      if (filters.maxWidth) queryParams.append('maxWidth', String(filters.maxWidth));
      if (filters.lighted !== null && filters.lighted !== undefined) {
        queryParams.append('lighted', String(filters.lighted));
      }
      if (filters.closed !== null && filters.closed !== undefined) {
        queryParams.append('closed', String(filters.closed));
      }
      if (filters.airport) queryParams.append('airport', filters.airport);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/runways?${queryParams}`);
      
      setResults(response.data.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching runways:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof RunwayFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleResultClick = (runway: any) => {
    if (runway.airportIdent) {
      navigate(`/airport/${runway.airportIdent}`);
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
              <label>Airport Code</label>
              <input
                type="text"
                placeholder="e.g., LFPG, CDG"
                value={filters.airport || ''}
                onChange={(e) => handleFilterChange('airport', e.target.value)}
              />
            </div>

            <div className="filter-section">
              <label>Surface Type</label>
              <select
                value={filters.surface || ''}
                onChange={(e) => handleFilterChange('surface', e.target.value)}
              >
                <option value="">All Surfaces</option>
                {surfaces.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Length (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minLength || ''}
                  onChange={(e) => handleFilterChange('minLength', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxLength || ''}
                  onChange={(e) => handleFilterChange('maxLength', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label>Width (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minWidth || ''}
                  onChange={(e) => handleFilterChange('minWidth', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxWidth || ''}
                  onChange={(e) => handleFilterChange('maxWidth', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label>Status</label>
              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="lighted"
                    checked={filters.lighted === true}
                    onChange={() => handleFilterChange('lighted', true)}
                  />
                  Lighted Only
                </label>
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="lighted"
                    checked={filters.lighted === false}
                    onChange={() => handleFilterChange('lighted', false)}
                  />
                  Not Lighted
                </label>
                <label className="checkbox-label">
                  <input
                    type="radio"
                    name="lighted"
                    checked={filters.lighted === null || filters.lighted === undefined}
                    onChange={() => handleFilterChange('lighted', null)}
                  />
                  All
                </label>
              </div>
            </div>

            <div className="filter-section">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={filters.closed === false}
                  onChange={(e) => handleFilterChange('closed', e.target.checked ? false : null)}
                />
                Exclude Closed Runways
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
              <span className="results-label">runways found</span>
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
                <p>Loading runways...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((runway) => (
                <div
                  key={runway.id}
                  className="result-card"
                  onClick={() => handleResultClick(runway)}
                >
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">
                        {runway.airportName || runway.airportIdent}
                      </h3>
                      <div className="result-badges">
                        {runway.surface && (
                          <span className="badge badge-primary">{runway.surface}</span>
                        )}
                        {runway.lighted && (
                          <span className="badge badge-success">Lighted</span>
                        )}
                        {runway.closed && (
                          <span className="badge badge-error">Closed</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      {runway.leIdent} / {runway.heIdent}
                    </div>

                    <div className="result-meta">
                      {runway.lengthFt && (
                        <div className="meta-item">
                          <Ruler size={14} />
                          <span className="meta-label">Length:</span>
                          <span className="meta-value">{runway.lengthFt.toLocaleString()} ft</span>
                        </div>
                      )}
                      {runway.widthFt && (
                        <div className="meta-item">
                          <Circle size={14} />
                          <span className="meta-label">Width:</span>
                          <span className="meta-value">{runway.widthFt.toLocaleString()} ft</span>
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
                <p className="empty-title">No runways found</p>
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