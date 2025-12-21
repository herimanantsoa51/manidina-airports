import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Navigation, Zap, MapPin, X, Copy, AlertCircle, Globe, Radio } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

interface NavaidFilters {
  type?: string;
  country?: string;
  usageType?: string;
  power?: string;
  minFrequency?: number;
  maxFrequency?: number;
  associatedAirport?: string;
  searchText?: string;
}

interface NavaidType {
  value: string;
  label: string;
  count: number;
  description: string;
}

export default function NavaidSearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<NavaidFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true); // Start loading immediately
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [countries, setCountries] = useState<any[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [navaidTypes, setNavaidTypes] = useState<NavaidType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);
  const initialLoadDone = useRef(false);
  const limit = 50;

  const usageTypes = [
    { value: 'HI', label: 'High Altitude' },
    { value: 'LO', label: 'Low Altitude' },
    { value: 'BOTH', label: 'Both Altitudes' },
    { value: 'TERM', label: 'Terminal' },
    { value: 'RNAV', label: 'RNAV' }
  ];

  const powerLevels = [
    { value: 'HIGH', label: 'High Power' },
    { value: 'MEDIUM', label: 'Medium Power' },
    { value: 'LOW', label: 'Low Power' },
    { value: 'UNKNOWN', label: 'Unknown Power' }
  ];

  const frequencyRanges = [
    { label: 'NDB Low', min: 190, max: 415, description: 'NDB Low Band' },
    { label: 'NDB High', min: 510, max: 1750, description: 'NDB High Band' },
    { label: 'VOR', min: 108000, max: 118000, description: 'VOR Frequencies (kHz)' },
    { label: 'DME', min: 960, max: 1215, description: 'DME/TACAN Frequencies (MHz)' },
    { label: 'ILS', min: 108000, max: 112000, description: 'ILS Localizer' }
  ];

  // Charger les données initiales
  useEffect(() => {
    loadCountries();
    fetchNavaidTypes();
  }, []);

  // Initial search - load all navaids on start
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

  const loadCountries = async () => {
    setLoadingCountries(true);
    try {
      const data = await fetchCountries({ limit: 300 });
      setCountries(data);
    } catch (error) {
      console.error('Error loading countries:', error);
    } finally {
      setLoadingCountries(false);
    }
  };

  const fetchNavaidTypes = async () => {
    setLoadingTypes(true);
    try {
      const response = await api.get('/navaids/types');
      setNavaidTypes(response.data);
    } catch (error) {
      console.error('Error fetching navaid types:', error);
    } finally {
      setLoadingTypes(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.country) queryParams.append('country', filters.country);
      if (filters.usageType) queryParams.append('usageType', filters.usageType);
      if (filters.power) queryParams.append('power', filters.power);
      if (filters.minFrequency) queryParams.append('minFrequency', String(filters.minFrequency));
      if (filters.maxFrequency) queryParams.append('maxFrequency', String(filters.maxFrequency));
      if (filters.associatedAirport) queryParams.append('airport', filters.associatedAirport);
      if (filters.searchText) queryParams.append('search', filters.searchText);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/navaids/search?${queryParams}`);
      
      setResults(response.data.data || []);
      setTotalResults(response.data.total || 0);
    } catch (error) {
      console.error('Error searching navaids:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof NavaidFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    // Always reset to page 1 when filter changes
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleResultClick = (navaid: any) => {
    navigate(`/navaid/${navaid.id}`);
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

  const formatFrequency = (freq: number, type: string) => {
    if (type === 'VOR' || type === 'ILS' || type === 'VOR-DME') {
      return (freq / 1000).toFixed(3) + ' MHz';
    }
    return freq.toLocaleString() + ' kHz';
  };

  const getNavaidColor = (type: string) => {
    switch (type) {
      case 'VOR': return 'var(--status-success)';
      case 'NDB': return 'var(--status-warning)';
      case 'DME': return 'var(--status-info)';
      case 'TACAN': return 'var(--status-error)';
      case 'VOR-DME': return 'var(--aviation-navy)';
      case 'VORTAC': return 'var(--aviation-sky)';
      default: return 'var(--neutral-500)';
    }
  };

  const getNavaidIcon = (type: string) => {
    if (type.includes('VOR')) return <Navigation size={14} />;
    if (type.includes('NDB')) return <Radio size={14} />;
    if (type.includes('DME')) return <Zap size={14} />;
    return <Navigation size={14} />;
  };

  // Calculer les filtres actifs
  const activeFiltersCount = Object.values(filters).filter(
    value => value !== undefined && value !== null && value !== ''
  ).length;

  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [stats, setStats] = useState<any[]>([]);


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
              <label>Search Navaid</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="Search by name, ident, airport..."
                  value={filters.searchText || ''}
                  onChange={(e) => handleFilterChange('searchText', e.target.value)}
                />
                {filters.searchText && (
                  <button
                    className="clear-input"
                    onClick={() => handleFilterChange('searchText', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-section">
              <label>Navaid Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
                disabled={loadingTypes}
              >
                <option value="">All Types</option>
                {loadingTypes ? (
                  <option value="">Loading types...</option>
                ) : (
                  navaidTypes.map(t => (
                    <option key={t.value} value={t.value}>
                      {t.label} ({t.count.toLocaleString()})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="filter-section">
              <label>Country</label>
              <select
                value={filters.country || ''}
                onChange={(e) => handleFilterChange('country', e.target.value)}
                disabled={loadingCountries}
              >
                <option value="">All Countries</option>
                {loadingCountries ? (
                  <option value="">Loading countries...</option>
                ) : (
                  countries.map(c => (
                    <option key={c.isoCode} value={c.isoCode}>
                      {c.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="filter-section">
              <label>Frequency Range</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={filters.minFrequency || ''}
                  onChange={(e) => handleFilterChange('minFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={filters.maxFrequency || ''}
                  onChange={(e) => handleFilterChange('maxFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div className="quick-buttons mt-2">
                {frequencyRanges.slice(0, 3).map(range => (
                  <button
                    key={range.label}
                    className="btn-secondary btn-xs"
                    onClick={() => {
                      handleFilterChange('minFrequency', range.min);
                      handleFilterChange('maxFrequency', range.max);
                    }}
                    title={range.description}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-section">
              <label>Usage Type</label>
              <select
                value={filters.usageType || ''}
                onChange={(e) => handleFilterChange('usageType', e.target.value)}
              >
                <option value="">All Usage Types</option>
                {usageTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Power Level</label>
              <select
                value={filters.power || ''}
                onChange={(e) => handleFilterChange('power', e.target.value)}
              >
                <option value="">All Power Levels</option>
                {powerLevels.map(p => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Associated Airport</label>
              <div className="input-with-clear">
                <input
                  type="text"
                  placeholder="e.g., LFPG, KJFK"
                  value={filters.associatedAirport || ''}
                  onChange={(e) => handleFilterChange('associatedAirport', e.target.value)}
                />
                {filters.associatedAirport && (
                  <button
                    className="clear-input"
                    onClick={() => handleFilterChange('associatedAirport', '')}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {stats.length > 0 && (
              <div className="filter-section">
                <label>Navaid Statistics</label>
                <div className="stats-grid">
                  {stats.map((stat) => (
                    <div key={stat.type} className="stat-item">
                      <div className="stat-label">{stat.type}</div>
                      <div className="stat-value">{stat.count.toLocaleString()}</div>
                      <div className="stat-range">
                        {stat.minFrequency.toLocaleString()}-{stat.maxFrequency.toLocaleString()} kHz
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="filter-section">
              <label>Quick Actions</label>
              <div className="quick-buttons">
                <button
                  className="btn-secondary btn-sm"
                  onClick={fetchNavaidTypes}
                  disabled={loadingTypes}
                >
                  Refresh Types
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('type', 'VOR');
                    handleFilterChange('minFrequency', 108000);
                    handleFilterChange('maxFrequency', 118000);
                  }}
                >
                  Show VORs
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('type', 'NDB');
                    handleFilterChange('minFrequency', 190);
                    handleFilterChange('maxFrequency', 1750);
                  }}
                >
                  Show NDBs
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="results-panel">
          <div className="results-header">
            <div className="results-info">
              <span className="results-count">{totalResults.toLocaleString()}</span>
              <span className="results-label">navaids found</span>
              {filters.type && (
                <span className="results-hint">
                  • Type: {filters.type}
                </span>
              )}
              {filters.country && (
                <span className="results-hint">
                  • Country: {countries.find(c => c.isoCode === filters.country)?.name || filters.country}
                </span>
              )}
            </div>
            <div className="results-actions">
              {/* <button
                className="btn-secondary btn-sm"
                onClick={fetchStats}
              >
                Refresh Stats
              </button> */}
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
                <p>Loading navaids...</p>
              </div>
            ) : results.length > 0 ? (
              results.map((navaid) => (
                <div
                  key={navaid.id}
                  className="result-card"
                  onClick={() => handleResultClick(navaid)}
                >
                  <div className="result-main">
                    <div className="result-header">
                      <h3 className="result-title">
                        {navaid.name}
                        {navaid.associatedAirport && (
                          <span className="result-subtitle-sm">
                            {' '}• {navaid.associatedAirport}
                          </span>
                        )}
                      </h3>
                      <div className="result-badges">
                        <span 
                          className="badge badge-primary"
                          style={{ backgroundColor: getNavaidColor(navaid.type) }}
                        >
                          {navaid.type}
                        </span>
                        {navaid.power && (
                          <span className="badge badge-info">{navaid.power}</span>
                        )}
                        {navaid.usageType && (
                          <span className="badge badge-secondary">{navaid.usageType}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      <div className="airport-info">
                        <Navigation size={12} />
                        <span>{navaid.ident}</span>
                        <span> • {navaid.isoCountry}</span>
                        {navaid.associatedAirport && (
                          <>
                            <span> • </span>
                            <MapPin size={12} />
                            <span>{navaid.associatedAirport}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="result-meta">
                      <div className="meta-item">
                        {getNavaidIcon(navaid.type)}
                        <span className="meta-label">Frequency:</span>
                        <span className="meta-value">
                          {formatFrequency(navaid.frequencyKhz, navaid.type)}
                        </span>
                        {navaid.frequencyKhz && (
                          <button
                            className="copy-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(
                                navaid.type === 'VOR' || navaid.type === 'ILS' || navaid.type === 'VOR-DME'
                                  ? (navaid.frequencyKhz / 1000).toFixed(3) + ' MHz'
                                  : navaid.frequencyKhz.toString() + ' kHz',
                                navaid.id
                              );
                            }}
                            title="Copy frequency"
                          >
                            {copiedId === navaid.id ? (
                              <AlertCircle size={12} color="var(--status-success)" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        )}
                      </div>
                      <div className="meta-item">
                        <Globe size={14} />
                        <span className="meta-label">Location:</span>
                        <span className="meta-value">
                          {navaid.latitudeDeg?.toFixed(6)}, {navaid.longitudeDeg?.toFixed(6)}
                        </span>
                      </div>
                      {navaid.elevationFt && (
                        <div className="meta-item">
                          <span className="meta-label">Elevation:</span>
                          <span className="meta-value">{navaid.elevationFt.toLocaleString()} ft</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <Navigation size={48} />
                <p className="empty-title">No navaids found</p>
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