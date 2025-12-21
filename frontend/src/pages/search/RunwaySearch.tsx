import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Ruler, Circle, Radar, ArrowRight, Compass, Database } from 'lucide-react';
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
  minHeading?: number;
  maxHeading?: number;
  showParallel?: boolean;
  showCrossing?: boolean;
  angleTolerance?: number;
}

interface SurfaceOption {
  value: string;
  label: string;
  count: number;
}

export default function RunwaySearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RunwayFilters>({
    angleTolerance: 5,
    showParallel: false,
    showCrossing: false,
  });
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true); // Start loading immediately
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [surfaces, setSurfaces] = useState<SurfaceOption[]>([]);
  const [loadingSurfaces, setLoadingSurfaces] = useState(false);
  const initialLoadDone = useRef(false);
  const limit = 50;

  // Fetch surfaces on component mount
  useEffect(() => {
    fetchSurfaces();
  }, []);

  // Initial search - load all runways on start
  useEffect(() => {
    if (!initialLoadDone.current) {
      initialLoadDone.current = true;
      handleSearch();
    }
  }, []);

  // Search when filters or page changes (with debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      handleSearch();
    }, 500);

    return () => clearTimeout(timer);
  }, [filters, currentPage]);

  const fetchSurfaces = async () => {
    setLoadingSurfaces(true);
    try {
      const response = await api.get('/runways/surfaces');
      setSurfaces(response.data);
    } catch (error) {
      console.error('Error fetching surfaces:', error);
    } finally {
      setLoadingSurfaces(false);
    }
  };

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
      if (filters.minHeading) queryParams.append('minHeading', String(filters.minHeading));
      if (filters.maxHeading) queryParams.append('maxHeading', String(filters.maxHeading));
      if (filters.showParallel) queryParams.append('showParallel', 'true');
      if (filters.showCrossing) queryParams.append('showCrossing', 'true');
      if (filters.angleTolerance) queryParams.append('angleTolerance', String(filters.angleTolerance));
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/runways/search?${queryParams}`);
      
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
    // Always reset to page 1 when filter changes
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      angleTolerance: 5,
      showParallel: false,
      showCrossing: false,
    });
    setCurrentPage(1);
  };

  const handleResultClick = (runway: any) => {
    if (runway.airportIdent) {
      navigate(`/airport/${runway.airportIdent}`);
    }
  };

  // Calculer les filtres actifs
  const activeFiltersCount = Object.entries(filters).filter(
    ([key, value]) => {
      if (key === 'angleTolerance') return value !== 5;
      if (key === 'showParallel' || key === 'showCrossing') return value === true;
      return value !== undefined && value !== null && value !== '';
    }
  ).length;

  // Formater l'angle pour l'affichage
  const formatHeading = (heading: number) => {
    return `${Math.round(heading)}°`;
  };

  // Calculer l'angle opposé
  const getOppositeHeading = (heading: number) => {
    return (heading + 180) % 360;
  };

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
              <label>Airport Code</label>
              <input
                type="text"
                placeholder="e.g., LFPG, CDG, KJFK"
                value={filters.airport || ''}
                onChange={(e) => handleFilterChange('airport', e.target.value)}
              />
            </div>

            <div className="filter-section">
              <label>Surface Type</label>
              <select
                value={filters.surface || ''}
                onChange={(e) => handleFilterChange('surface', e.target.value)}
                disabled={loadingSurfaces}
              >
                <option value="">All Surfaces</option>
                {loadingSurfaces ? (
                  <option value="">Loading surfaces...</option>
                ) : (
                  surfaces.map(s => (
                    <option key={s.value} value={s.value}>
                      {s.label} ({s.count.toLocaleString()})
                    </option>
                  ))
                )}
              </select>
              <button 
                className="btn-secondary btn-sm mt-2"
                onClick={fetchSurfaces}
                disabled={loadingSurfaces}
              >
                <Database size={12} />
                Refresh Surfaces
              </button>
            </div>

            <div className="filter-section">
              <label>Runway Length (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minLength || ''}
                  onChange={(e) => handleFilterChange('minLength', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxLength || ''}
                  onChange={(e) => handleFilterChange('maxLength', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label>Runway Width (feet)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minWidth || ''}
                  onChange={(e) => handleFilterChange('minWidth', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxWidth || ''}
                  onChange={(e) => handleFilterChange('maxWidth', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
            </div>

            <div className="filter-section">
              <label>Runway Heading</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min (0-359°)"
                  min="0"
                  max="359"
                  value={filters.minHeading || ''}
                  onChange={(e) => handleFilterChange('minHeading', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max (0-359°)"
                  min="0"
                  max="359"
                  value={filters.maxHeading || ''}
                  onChange={(e) => handleFilterChange('maxHeading', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div className="filter-hint">
                Ex: 80-100° pour les pistes orientées Est
              </div>
            </div>

            <div className="filter-section">
              <label>Special Analysis</label>
              <div className="checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.showParallel || false}
                    onChange={(e) => handleFilterChange('showParallel', e.target.checked)}
                  />
                  Show Parallel Runways Only
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.showCrossing || false}
                    onChange={(e) => handleFilterChange('showCrossing', e.target.checked)}
                  />
                  Show Crossing Runways Only
                </label>
              </div>
            </div>

            {(filters.showParallel || filters.showCrossing) && (
              <div className="filter-section">
                <label>Angle Tolerance (°)</label>
                <input
                  type="range"
                  min="1"
                  max="20"
                  step="1"
                  value={filters.angleTolerance || 5}
                  onChange={(e) => handleFilterChange('angleTolerance', Number(e.target.value))}
                />
                <div className="range-label">
                  <span>1°</span>
                  <span>Current: {filters.angleTolerance || 5}°</span>
                  <span>20°</span>
                </div>
              </div>
            )}

            <div className="filter-section">
              <label>Lighting</label>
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
                        {runway.iataCode && ` (${runway.iataCode})`}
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
                        {runway.isParallel && (
                          <span className="badge badge-info">Parallel</span>
                        )}
                        {runway.isCrossing && (
                          <span className="badge badge-warning">Crossing</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      Runway {runway.leIdent} / {runway.heIdent}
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
                      {runway.leHeadingDegt && (
                        <div className="meta-item">
                          <Compass size={14} />
                          <span className="meta-label">LE Heading:</span>
                          <span className="meta-value">{formatHeading(runway.leHeadingDegt)}</span>
                        </div>
                      )}
                      {runway.heHeadingDegt && (
                        <div className="meta-item">
                          <ArrowRight size={14} />
                          <span className="meta-label">HE Heading:</span>
                          <span className="meta-value">{formatHeading(runway.heHeadingDegt)}</span>
                        </div>
                      )}
                      {runway.parallelCount > 1 && (
                        <div className="meta-item">
                          <Radar size={14} />
                          <span className="meta-label">Parallel runways:</span>
                          <span className="meta-value">{runway.parallelCount}</span>
                        </div>
                      )}
                      {runway.crossingCount > 0 && (
                        <div className="meta-item">
                          <Radar size={14} />
                          <span className="meta-label">Crossing runways:</span>
                          <span className="meta-value">{runway.crossingCount}</span>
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