import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchRegionDetails } from '../lib/api';
import type { RegionDetailsResponse, RegionAirport } from '../types/airport';
import { ArrowLeft, MapPin, Plane, Map, Navigation, ChevronRight, Globe, Users, Building, Search, Filter } from 'lucide-react';
import '../styles/region-details.css';

const RegionDetailsPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<RegionDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  const limit = 50;

  useEffect(() => {
    const loadData = async () => {
      if (!code) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const regionData = await fetchRegionDetails(code);
        setData(regionData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load region details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [code]);

  // Search with debounce
  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    const timeout = setTimeout(() => {
      handleSearch();
    }, 500);

    setSearchTimeout(timeout);

    return () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout);
      }
    };
  }, [filter, currentPage]);

  const handleSearch = () => {
    // Just trigger a re-filter of the data we already have
    // In a real app, this would call an API with pagination
  };

  const filteredAirports = data?.airports.filter(airport => {
    if (!filter) return true;
    const search = filter.toLowerCase();
    return (
      airport.name.toLowerCase().includes(search) ||
      airport.ident.toLowerCase().includes(search) ||
      airport.iataCode?.toLowerCase().includes(search) ||
      airport.municipality?.toLowerCase().includes(search)
    );
  }) || [];

  // Calculate pagination
  const totalPages = Math.ceil(filteredAirports.length / limit);
  const startIndex = (currentPage - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedAirports = filteredAirports.slice(startIndex, endIndex);

  const navigateToAirport = (ident: string) => {
    navigate(`/airport/${ident}`);
  };

  const navigateToMap = (ident: string) => {
    navigate(`/?airport=${ident}&focus=true`);
  };

  const navigateToCountry = (countryCode: string) => {
    navigate(`/country/${countryCode}`);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearFilter = () => {
    setFilter('');
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="region-details-page loading">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading region details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="region-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Region not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { region, statistics } = data;

  const CONTINENT_NAMES: Record<string, string> = {
    'AF': 'Africa',
    'AN': 'Antarctica',
    'AS': 'Asia',
    'EU': 'Europe',
    'NA': 'North America',
    'OC': 'Oceania',
    'SA': 'South America'
  };

  return (
    <div className="region-details-page">
      {/* Header */}
      <div className="region-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Back
        </button>
        
        <div className="region-hero">
          <div className="region-icon">
            <Navigation size={48} />
          </div>
          <div className="region-info">
            <h1>{region.name}</h1>
            <div className="region-meta">
              <span className="meta-item">
                <strong>Code:</strong> {region.code}
              </span>
              <button 
                className="meta-item clickable"
                onClick={() => navigateToCountry(region.isoCountry)}
              >
                <strong>Country:</strong> {region.isoCountry}
              </button>
              <span className="meta-item">
                <strong>Continent:</strong> {CONTINENT_NAMES[region.continent] || region.continent}
              </span>
            </div>
            {region.wikipediaLink && (
              <a 
                href={region.wikipediaLink} 
                target="_blank" 
                rel="noopener noreferrer"
                className="wiki-link"
              >
                View on Wikipedia
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="stats-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <MapPin size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.total.toLocaleString()}</div>
              <div className="stat-label">Total Airports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Plane size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.scheduled.toLocaleString()}</div>
              <div className="stat-label">Scheduled Service</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Building size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.large.toLocaleString()}</div>
              <div className="stat-label">Large Airports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Building size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.medium.toLocaleString()}</div>
              <div className="stat-label">Medium Airports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <MapPin size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.small.toLocaleString()}</div>
              <div className="stat-label">Small Airports</div>
            </div>
          </div>
        </div>
      </div>

      {/* Airports List */}
      <div className="airports-section">
        <div className="section-header">
          <div className="header-title">
            <MapPin size={20} />
            <h2>Airports in {region.name}</h2>
            <span className="total-count">{filteredAirports.length} airports</span>
          </div>
          <div className="search-box">
            <div className="search-input-wrapper">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search airports by name, code, or city..."
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="search-input"
              />
              {filter && (
                <button 
                  className="clear-search"
                  onClick={handleClearFilter}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {paginatedAirports.length === 0 ? (
          <div className="empty-state">
            <MapPin size={48} />
            <p>No airports found</p>
            {filter && (
              <button 
                className="btn-clear-filter"
                onClick={handleClearFilter}
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="airports-grid">
              {paginatedAirports.map((airport: RegionAirport) => (
                <div key={airport.id} className="airport-card" onClick={() => navigateToAirport(airport.ident)}>
                  <div className="airport-header">
                    <div className="airport-codes">
                      {airport.iataCode && (
                        <span className="code-badge iata">{airport.iataCode}</span>
                      )}
                      {airport.icaoCode && (
                        <span className="code-badge icao">{airport.icaoCode}</span>
                      )}
                      {!airport.iataCode && !airport.icaoCode && (
                        <span className="code-badge ident">{airport.ident}</span>
                      )}
                    </div>
                    <span className={`type-badge ${airport.scheduledService ? 'scheduled' : ''}`}>
                      {airport.type.replace('_', ' ')}
                    </span>
                  </div>
                  
                  <h3 className="airport-name">{airport.name}</h3>
                  
                  {airport.municipality && (
                    <div className="airport-location">
                      <MapPin size={14} />
                      <span>{airport.municipality}</span>
                    </div>
                  )}

                  <div className="airport-actions">
                    <button 
                      className="btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateToMap(airport.ident);
                      }}
                    >
                      <Map size={14} />
                      Map
                    </button>
                    <button 
                      className="btn-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateToAirport(airport.ident);
                      }}
                    >
                      View Details
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <ArrowLeft size={16} />
                  Previous
                </button>
                
                <div className="pagination-info">
                  <span>Page {currentPage} of {totalPages}</span>
                  <span className="pagination-stats">
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredAirports.length)} of {filteredAirports.length} airports
                  </span>
                </div>
                
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ArrowLeft size={16} style={{ transform: 'rotate(180deg)' }} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default RegionDetailsPage;