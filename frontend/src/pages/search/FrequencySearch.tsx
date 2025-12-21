import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, ChevronRight, Radio } from 'lucide-react';
import api from '../../lib/api';

interface FrequencyFilters {
  type?: string;
  minFrequency?: number;
  maxFrequency?: number;
  airport?: string;
}

export default function FrequencySearch() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FrequencyFilters>({});
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 50;

  const frequencyTypes = [
    { value: 'TWR', label: 'Tower' },
    { value: 'GND', label: 'Ground' },
    { value: 'APP', label: 'Approach' },
    { value: 'DEP', label: 'Departure' },
    { value: 'ATIS', label: 'ATIS' },
    { value: 'CTAF', label: 'CTAF' },
    { value: 'UNICOM', label: 'UNICOM' },
    { value: 'MULTICOM', label: 'MULTICOM' },
    { value: 'FSS', label: 'Flight Service' },
    { value: 'AWOS', label: 'AWOS' },
    { value: 'ASOS', label: 'ASOS' }
  ];

  useEffect(() => {
    handleSearch();
  }, [currentPage]);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      
      if (filters.type) queryParams.append('type', filters.type);
      if (filters.minFrequency) queryParams.append('minFrequency', String(filters.minFrequency));
      if (filters.maxFrequency) queryParams.append('maxFrequency', String(filters.maxFrequency));
      if (filters.airport) queryParams.append('airport', filters.airport);
      
      queryParams.append('limit', String(limit));
      queryParams.append('offset', String((currentPage - 1) * limit));

      const response = await api.get(`/frequencies?${queryParams}`);
      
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
              <label>Frequency Type</label>
              <select
                value={filters.type || ''}
                onChange={(e) => handleFilterChange('type', e.target.value)}
              >
                <option value="">All Types</option>
                {frequencyTypes.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-section">
              <label>Frequency Range (MHz)</label>
              <div className="range-inputs">
                <input
                  type="number"
                  step="0.001"
                  placeholder="Min"
                  value={filters.minFrequency || ''}
                  onChange={(e) => handleFilterChange('minFrequency', e.target.value ? Number(e.target.value) : undefined)}
                />
                <span>to</span>
                <input
                  type="number"
                  step="0.001"
                  placeholder="Max"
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
                  VHF Aviation
                </button>
                <button
                  className="btn-secondary btn-sm"
                  onClick={() => {
                    handleFilterChange('minFrequency', 225.0);
                    handleFilterChange('maxFrequency', 400.0);
                  }}
                >
                  UHF Military
                </button>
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
              <span className="results-label">frequencies found</span>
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
                      </h3>
                      <div className="result-badges">
                        <span className="badge badge-primary">{freq.type}</span>
                        <span className="badge badge-info">{freq.frequencyMhz} MHz</span>
                      </div>
                    </div>
                    
                    <div className="result-subtitle">
                      {freq.airportIdent}
                    </div>

                    <div className="result-meta">
                      <div className="meta-item">
                        <Radio size={14} />
                        <span className="meta-value">{freq.frequencyMhz} MHz</span>
                      </div>
                    </div>
                  </div>

                  <ChevronRight className="result-arrow" size={20} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <Search size={48} />
                <p className="empty-title">No frequencies found</p>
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