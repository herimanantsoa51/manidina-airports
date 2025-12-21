import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Radio, MapPin, X, AlertCircle, Copy } from 'lucide-react';
import api from '../../lib/api';

interface FrequencyFilters {
  type?: string;
  minFrequency?: number;
  maxFrequency?: number;
  airport?: string;
  description?: string;
}

interface FrequencyType {
  value: string;
  label: string;
  count: number;
}

export default function FrequencySearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FrequencyFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true); // Start loading immediately
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [frequencyTypes, setFrequencyTypes] = useState<FrequencyType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const initialLoadDone = useRef(false);
  const limit = 50;

  // Charger les types de fréquences au démarrage
  useEffect(() => {
    fetchFrequencyTypes();
  }, []);

  // Initial search - load all frequencies on start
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

  const fetchFrequencyTypes = async () => {
    setLoadingTypes(true);
    try {
      const response = await api.get('/frequencies/types');
      setFrequencyTypes(response.data);
    } catch (error) {
      console.error('Error fetching frequency types:', error);
    } finally {
      setLoadingTypes(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.minFrequency) queryParams.append('minFrequency', String(filters.minFrequency));
      if (filters.maxFrequency) queryParams.append('maxFrequency', String(filters.maxFrequency));
      if (filters.airport) queryParams.append('airport', filters.airport);
      if (filters.description) queryParams.append('description', filters.description);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/frequencies/search?${queryParams}`);
      
      setResults(response.data.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching frequencies:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof FrequencyFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    // Always reset to page 1 when filter changes
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleResultClick = (frequency: any) => {
    if (frequency.airportIdent) {
      navigate(`/airport/${frequency.airportIdent}`);
    }
  };

  const copyToClipboard = async (text: string, id: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const formatFrequency = (freq: number) => {
    return freq.toFixed(3).replace(/\.?0+$/, '');
  };

  const getFrequencyBand = (freq: number) => {
    if (freq >= 118 && freq <= 137) return 'VHF';
    if (freq >= 225 && freq <= 400) return 'UHF';
    if (freq >= 75 && freq <= 118) return 'MF';
    return 'Other';
  };

  const getFrequencyColor = (freq: number) => {
    if (freq >= 118 && freq <= 137) return 'var(--status-success)';
    if (freq >= 225 && freq <= 400) return 'var(--status-warning)';
    return 'var(--neutral-500)';
  };

  // Calculer les filtres actifs
  const activeFiltersCount = Object.values(filters).filter(
    value => value !== undefined && value !== null && value !== ''
  ).length;

  const [copiedId, setCopiedId] = useState<number | null>(null);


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
              Clear All
            </button>
          </div>

          <div className="filter-sections">
            <div className="filter-section">
              <label>Airport Code</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="e.g., LFPG, CDG, KJFK"
                  value={filters.airport || ''}
                  onChange={(e) => handleFilterChange('airport', e.target.value)}
                />
                {filters.airport && (
                  <button
                    className="clear-input"
                    onClick={() => handleFilterChange('airport', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-section">
              <label>Frequency Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                disabled={loadingTypes}
              >
                <option value="">All Types</option>
                {loadingTypes ? (
                  <option value="">Loading types...</option>
                ) : (
                  frequencyTypes.map(t => (
                    <option key={t.value} value={t.value}>
                      {t.label} ({t.count.toLocaleString()})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="filter-section">
              <label>Description Search</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="Search in description..."
                  value={filters.description || ''}
                  onChange={(e) => handleFilterChange('description', e.target.value)}
                />
                {filters.description && (
                  <button
                    className="clear-input"
                    onClick={() => handleFilterChange('description', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-section">
              <label>Frequency Range (MHz)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  step="0.001"
                  placeholder="Min"
                  min="0"
                  value={filters.minFrequency || ''}
                  onChange={(e) => handleFilterChange('minFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  step="0.001"
                  placeholder="Max"
                  min="0"
                  value={filters.maxFrequency || ''}
                  onChange={(e) => handleFilterChange('maxFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div className="filter-hint">
                Common ranges: VHF 118.0-137.0, UHF 225.0-400.0
              </div>
            </div>

            <div className="filter-section">
              <label>Quick Ranges</label>
              <div className="quick-buttons">
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('minFrequency', 118.0);
                    handleFilterChange('maxFrequency', 137.0);
                  }}
                >
                  VHF Aviation (118-137)
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('minFrequency', 225.0);
                    handleFilterChange('maxFrequency', 400.0);
                  }}
                >
                  UHF Military (225-400)
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('minFrequency', 108.0);
                    handleFilterChange('maxFrequency', 118.0);
                  }}
                >
                  VOR/ILS (108-118)
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('minFrequency', 75.0);
                    handleFilterChange('maxFrequency', 108.0);
                  }}
                >
                  NDB (75-108)
                </button>
              </div>
            </div>

            {/* {stats.length > 0 && (
              <div className="filter-section">
                <label>Frequency Statistics</label>
                <div className="stats-grid">
                  {stats.map((stat) => (
                    <div key={stat.type} className="stat-item">
                      <div className="stat-label">{stat.type}</div>
                      <div className="stat-value">{stat.count.toLocaleString()}</div>
                      <div className="stat-range">
                        {formatFrequency(stat.minFreq)}-{formatFrequency(stat.maxFreq)} MHz
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )} */}
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">frequencies found</span>
              {filters.minFrequency && filters.maxFrequency && (
                <span className="results-hint">
                  ({filters.minFrequency}-{filters.maxFrequency} MHz)
                </span>
              )}
            </div>
            <div className="results-actions">
              <button
                className="btn-secondary btn-sm"
                onClick={fetchFrequencyTypes}
                disabled={loadingTypes}
              >
                Refresh Types
              </button>
              <button
                className="btn-secondary btn-sm"
                onClick={() => setShowFilters(!showFilters)}
              >
                {showFilters ? 'Hide' : 'Show'} Filters
              </button>
            </div>
          </div>

          <div className="results-list">
            {loading ? (
              <div className="loading-state">
                <div className="spinner"></div>
                <p>Loading frequencies...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((freq) => (
                <div
                  key={freq.id}
                  className="result-card"
                  onClick={() => handleResultClick(freq)}
                >
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">
                        {freq.description || freq.airportIdent}
                        {freq.airportName && (
                          <span className="result-subtitle-sm">
                            {' '}• {freq.airportName}
                          </span>
                        )}
                      </h3>
                      <div className="result-badges">
                        <span className="badge badge-primary">{freq.type}</span>
                        <span 
                          className="badge badge-info"
                          style={{ backgroundColor: getFrequencyColor(freq.frequencyMhz) }}
                        >
                          {formatFrequency(freq.frequencyMhz)} MHz
                        </span>
                        <span className="badge badge-secondary">
                          {getFrequencyBand(freq.frequencyMhz)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      <div className="airport-info">
                        <MapPin size={12} />
                        <span>{freq.airportIdent}</span>
                        {freq.iataCode && <span> • {freq.iataCode}</span>}
                        {freq.icaoCode && <span> • {freq.icaoCode}</span>}
                        {freq.municipality && <span> • {freq.municipality}</span>}
                      </div>
                    </div>

                    <div className="result-meta">
                      <div className="meta-item">
                        <Radio size={14} />
                        <span className="meta-label">Frequency:</span>
                        <span className="meta-value">{formatFrequency(freq.frequencyMhz)} MHz</span>
                        <button
                          className="copy-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            copyToClipboard(formatFrequency(freq.frequencyMhz), freq.id);
                          }}
                          title="Copy frequency"
                        >
                          {copiedId === freq.id ? (
                            <AlertCircle size={12} color="var(--status-success)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                      <div className="meta-item">
                        <span className="meta-label">Type:</span>
                        <span className="meta-value">{freq.type}</span>
                      </div>
                      {freq.airportElevation && (
                        <div className="meta-item">
                          <span className="meta-label">Elevation:</span>
                          <span className="meta-value">{freq.airportElevation} ft</span>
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
                <p className="empty-title">No frequencies found</p>
                <p className="empty-hint">
                  {activeFiltersCount > 0 
                    ? 'Try adjusting your search filters'
                    : 'Start by entering search criteria'
                  }
                </p>
                {activeFiltersCount > 0 && (
                  <button
                    className="btn-primary btn-sm"
                    onClick={handleClearFilters}
                  >
                    Clear All Filters
                  </button>
                )}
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