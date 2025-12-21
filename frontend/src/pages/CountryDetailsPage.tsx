import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCountryDetails } from '../lib/api';
import type { CountryDetailsResponse } from '../types/airport';
import { ArrowLeft, Globe, MapPin, Map, Plane, Navigation, Users, ChevronRight } from 'lucide-react';
import '../styles/country-details.css';

const CountryDetailsPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<CountryDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'airports' | 'regions' | 'airlines'>('overview');

  useEffect(() => {
    const loadData = async () => {
      if (!code) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const countryData = await fetchCountryDetails(code);
        setData(countryData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load country details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [code]);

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

  const navigateToAirport = (ident: string) => {
    navigate(`/airport/${ident}`);
  };

  const navigateToMap = (ident: string) => {
    navigate(`/?airport=${ident}&focus=true`);
  };

  const navigateToRegion = (code: string) => {
    navigate(`/region/${code}`);
  };

  const navigateToAirline = (id: number) => {
    navigate(`/airline/${id}`);
  };

  if (loading) {
    return (
      <div className="country-details-page loading">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading country details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="country-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Country not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { country, statistics, regions, airports, topAirlines } = data;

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
    <div className="country-details-page">
      {/* Header */}
      <div className="country-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
          Back
        </button>
        
        <div className="country-hero">
          <div className="country-flag">
            <Globe size={48} />
          </div>
          <div className="country-info">
            <h1>{country.name}</h1>
            <div className="country-meta">
              <span className="meta-item">
                <strong>Code:</strong> {country.isoCode}
              </span>
              <span className="meta-item">
                <strong>Continent:</strong> {CONTINENT_NAMES[country.continent] || country.continent}
              </span>
            </div>
            {country.wikipediaLink && (
              <a 
                href={country.wikipediaLink} 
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
              <div className="stat-value">{statistics.totalAirports.toLocaleString()}</div>
              <div className="stat-label">Airports</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Plane size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.scheduledAirports.toLocaleString()}</div>
              <div className="stat-label">Scheduled</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Navigation size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.totalRegions.toLocaleString()}</div>
              <div className="stat-label">Regions</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Users size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.airlinesCount.toLocaleString()}</div>
              <div className="stat-label">Airlines</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Map size={20} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.runwaysCount.toLocaleString()}</div>
              <div className="stat-label">Runways</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-section">
        <div className="tabs-container">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Globe size={16} />
            Overview
          </button>
          <button 
            className={`tab-btn ${activeTab === 'airports' ? 'active' : ''}`}
            onClick={() => setActiveTab('airports')}
          >
            <MapPin size={16} />
            Airports
            <span className="tab-count">{airports.length}</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === 'regions' ? 'active' : ''}`}
            onClick={() => setActiveTab('regions')}
          >
            <Navigation size={16} />
            Regions
            <span className="tab-count">{regions.length}</span>
          </button>
          <button 
            className={`tab-btn ${activeTab === 'airlines' ? 'active' : ''}`}
            onClick={() => setActiveTab('airlines')}
          >
            <Users size={16} />
            Airlines
            <span className="tab-count">{topAirlines.length}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="content-section">
        {activeTab === 'overview' && (
          <div className="overview-content">
            <div className="content-grid">
              <div className="content-card">
                <div className="card-header">
                  <h3>
                    <Navigation size={18} />
                    Top Regions
                  </h3>
                </div>
                <div className="card-list">
                  {regions.slice(0, 5).map(region => (
                    <div 
                      key={region.id} 
                      className="list-item clickable"
                      onClick={() => navigateToRegion(region.code)}
                    >
                      <div className="item-info">
                        <div className="item-code">{region.code}</div>
                        <div className="item-name">{region.name}</div>
                      </div>
                      <ChevronRight size={16} />
                    </div>
                  ))}
                </div>
                {regions.length > 5 && (
                  <div className="card-footer">
                    <button 
                      className="btn-view-all"
                      onClick={() => setActiveTab('regions')}
                    >
                      View all {regions.length} regions
                    </button>
                  </div>
                )}
              </div>

              <div className="content-card">
                <div className="card-header">
                  <h3>
                    <Users size={18} />
                    Top Airlines
                  </h3>
                </div>
                <div className="card-list">
                  {topAirlines.slice(0, 5).map(airline => (
                    <div 
                      key={airline.id} 
                      className="list-item clickable"
                      onClick={() => navigateToAirline(airline.id)}
                    >
                      <div className="item-info">
                        <div className="item-codes">
                          {airline.iataCode && <span className="code-badge iata">{airline.iataCode}</span>}
                          {airline.icaoCode && <span className="code-badge icao">{airline.icaoCode}</span>}
                        </div>
                        <div className="item-name">{airline.name}</div>
                      </div>
                      <div className="item-meta">
                        <span className="route-count">{airline.routeCount} routes</span>
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  ))}
                </div>
                {topAirlines.length > 5 && (
                  <div className="card-footer">
                    <button 
                      className="btn-view-all"
                      onClick={() => setActiveTab('airlines')}
                    >
                      View all {topAirlines.length} airlines
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'airports' && (
          <div className="airports-content">
            <div className="content-header">
              <h2>
                <MapPin size={20} />
                Airports in {country.name}
              </h2>
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search airports by name, code, or city..."
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="search-input"
                />
              </div>
            </div>

            {filteredAirports.length === 0 ? (
              <div className="empty-state">
                <MapPin size={48} />
                <p>No airports found</p>
                {filter && (
                  <button 
                    className="btn-clear-filter"
                    onClick={() => setFilter('')}
                  >
                    Clear search
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="airports-grid">
                  {filteredAirports.map((airport) => (
                    <div key={airport.id} className="airport-card">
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
                          onClick={() => navigateToMap(airport.ident)}
                        >
                          <Map size={14} />
                          Map
                        </button>
                        <button 
                          className="btn-primary"
                          onClick={() => navigateToAirport(airport.ident)}
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="results-info">
                  Showing {filteredAirports.length} of {airports.length} airports
                  {filter && ' (filtered)'}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'regions' && (
          <div className="regions-content">
            <div className="content-header">
              <h2>
                <Navigation size={20} />
                Regions in {country.name}
              </h2>
            </div>
            <div className="regions-grid">
              {regions.map(region => (
                <div 
                  key={region.id} 
                  className="region-card"
                  onClick={() => navigateToRegion(region.code)}
                >
                  <div className="region-header">
                    <div className="region-code">{region.code}</div>
                    <ChevronRight size={18} />
                  </div>
                  <div className="region-name">{region.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'airlines' && (
          <div className="airlines-content">
            <div className="content-header">
              <h2>
                <Users size={20} />
                Airlines from {country.name}
              </h2>
            </div>
            <div className="airlines-grid">
              {topAirlines.map(airline => (
                <div 
                  key={airline.id} 
                  className="airline-card"
                  onClick={() => navigateToAirline(airline.id)}
                >
                  <div className="airline-header">
                    <div className="airline-codes">
                      {airline.iataCode && <span className="code-badge iata">{airline.iataCode}</span>}
                      {airline.icaoCode && <span className="code-badge icao">{airline.icaoCode}</span>}
                    </div>
                    <span className="route-count">{airline.routeCount} routes</span>
                  </div>
                  <div className="airline-name">{airline.name}</div>
                  <div className="airline-footer">
                    <span>View Details</span>
                    <ChevronRight size={16} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CountryDetailsPage;