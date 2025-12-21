import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Navigation, Zap } from 'lucide-react';
import api, { fetchCountries } from '../../lib/api';

interface NavaidFilters {
  type?: string;
  country?: string;
  usageType?: string;
  power?: string;
  minFrequency?: number;
  maxFrequency?: number;
  associatedAirport?: string;
}

export default function NavaidSearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<NavaidFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [countries, setCountries] = useState<any[]>([]);
  const limit = 50;

  const navaidTypes = ['VOR', 'NDB', 'DME', 'TACAN', 'VOR-DME', 'VORTAC', 'NDB-DME'];
  const usageTypes = ['HI', 'LO', 'BOTH', 'TERM', 'RNAV'];
  const powerLevels = ['HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'];

  useEffect(() => {
    loadCountries();
  }, []);

  useEffect(() => {
    handleSearch();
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
      
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.country) queryParams.append('country', filters.country);
      if (filters.usageType) queryParams.append('usageType', filters.usageType);
      if (filters.power) queryParams.append('power', filters.power);
      if (filters.minFrequency) queryParams.append('minFrequency', String(filters.minFrequency));
      if (filters.maxFrequency) queryParams.append('maxFrequency', String(filters.maxFrequency));
      if (filters.associatedAirport) queryParams.append('airport', filters.associatedAirport);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/navaids?${queryParams}`);
      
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
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  const handleResultClick = (navaid: any) => {
    navigate(`/navaid/${navaid.id}`);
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
              <label>Navaid Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All Types</option>
                {navaidTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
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

            <div className="filter-section">
              <label>Usage Type</label>
              <select
                value={filters.usageType || ''}
                onChange={(e) => handleFilterChange('usageType', e.target.value)}
              >
                <option value="">All Usage Types</option>
                {usageTypes.map(t => (
                  <option key={t} value={t}>
                    {t === 'HI' ? 'High Altitude' : 
                     t === 'LO' ? 'Low Altitude' : 
                     t === 'TERM' ? 'Terminal' : t}
                  </option>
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
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Frequency Range (kHz)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  placeholder="Min"
                  value={filters.minFrequency || ''}
                  onChange={(e) => handleFilterChange('minFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={filters.maxFrequency || ''}
                  onChange={(e) => handleFilterChange('maxFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
              </div>
              <div className="filter-hint">
                NDB: 190-1750 kHz, VOR: 108-118 MHz
              </div>
            </div>

            <div className="filter-section">
              <label>Associated Airport</label>
              <input
                type="text"
                placeholder="e.g., LFPG"
                value={filters.associatedAirport || ''}
                onChange={(e) => handleFilterChange('associatedAirport', e.target.value)}
              />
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
              <span className="results-label">navaids found</span>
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
                      <h3 className="result-title">{navaid.name}</h3>
                      <div className="result-badges">
                        <span className="badge badge-primary">{navaid.type}</span>
                        {navaid.power && (
                          <span className="badge badge-info">{navaid.power}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      {navaid.ident} • {navaid.isoCountry}
                    </div>

                    <div className="result-meta">
                      {navaid.frequencyKhz && (
                        <div className="meta-item">
                          <Navigation size={14} />
                          <span className="meta-label">Frequency:</span>
                          <span className="meta-value">{navaid.frequencyKhz} kHz</span>
                        </div>
                      )}
                      {navaid.usageType && (
                        <div className="meta-item">
                          <Zap size={14} />
                          <span className="meta-label">Usage:</span>
                          <span className="meta-value">{navaid.usageType}</span>
                        </div>
                      )}
                      {navaid.associatedAirport && (
                        <div className="meta-item">
                          <span className="meta-label">Airport:</span>
                          <span className="meta-value">{navaid.associatedAirport}</span>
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
                <p className="empty-title">No navaids found</p>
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