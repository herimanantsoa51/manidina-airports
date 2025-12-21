import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchCountryDetails } from '../lib/api';
import type { CountryDetailsResponse } from '../types/airport';
import { ArrowLeft, Globe, MapPin, Map } from 'lucide-react';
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
      <div className="country-details-page">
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
          <div className="country-flag-large">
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
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{statistics.totalAirports}</div>
          <div className="stat-label">Total Airports</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.scheduledAirports}</div>
          <div className="stat-label">Scheduled Service</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.totalRegions}</div>
          <div className="stat-label">Regions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.airlinesCount}</div>
          <div className="stat-label">Airlines</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.runwaysCount}</div>
          <div className="stat-label">Runways</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="country-tabs">
        <button 
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button 
          className={`tab ${activeTab === 'airports' ? 'active' : ''}`}
          onClick={() => setActiveTab('airports')}
        >
          Airports ({airports.length})
        </button>
        <button 
          className={`tab ${activeTab === 'regions' ? 'active' : ''}`}
          onClick={() => setActiveTab('regions')}
        >
          Regions ({regions.length})
        </button>
        <button 
          className={`tab ${activeTab === 'airlines' ? 'active' : ''}`}
          onClick={() => setActiveTab('airlines')}
        >
          Airlines ({topAirlines.length})
        </button>
      </div>

      {/* Content */}
      <div className="country-content">
        {activeTab === 'overview' && (
          <div className="overview-section">
            <div className="overview-grid">
              {/* Top Regions */}
              <div className="overview-card">
                <h3>Top Regions</h3>
                <div className="list-items">
                  {regions.slice(0, 5).map(region => (
                    <div 
                      key={region.id} 
                      className="list-item clickable"
                      onClick={() => navigateToRegion(region.code)}
                    >
                      <div className="item-codes">
                        <span className="code">{region.code}</span>
                      </div>
                      <span className="item-name">{region.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Airlines */}
              <div className="overview-card">
                <h3>Top Airlines</h3>
                <div className="list-items">
                  {topAirlines.slice(0, 5).map(airline => (
                    <div 
                      key={airline.id} 
                      className="list-item clickable"
                      onClick={() => navigateToAirline(airline.id)}
                    >
                      <div className="item-codes">
                        {airline.iataCode && <span className="code iata">{airline.iataCode}</span>}
                        {airline.icaoCode && <span className="code icao">{airline.icaoCode}</span>}
                      </div>
                      <span className="item-name">{airline.name}</span>
                      <span className="item-count">{airline.routeCount} routes</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'airports' && (
          <div className="airports-section">
            <div className="section-header">
              <h2>Airports in {country.name}</h2>
              <input
                type="text"
                placeholder="Search airports..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="filter-input"
              />
            </div>

            {filteredAirports.length === 0 ? (
              <div className="empty-state">
                <p>No airports found</p>
              </div>
            ) : (
              <div className="airports-grid">
                {filteredAirports.map((airport) => (
                  <div key={airport.id} className="airport-card">
                    <div className="airport-card-header">
                      <div className="airport-codes">
                        {airport.iataCode && (
                          <span className="code iata">{airport.iataCode}</span>
                        )}
                        {airport.icaoCode && (
                          <span className="code icao">{airport.icaoCode}</span>
                        )}
                        {!airport.iataCode && !airport.icaoCode && (
                          <span className="code ident">{airport.ident}</span>
                        )}
                      </div>
                      <span className={`type-badge ${airport.scheduledService ? 'scheduled' : ''}`}>
                        {airport.type.replace('_', ' ')}
                      </span>
                    </div>
                    
                    <h3 className="airport-name">{airport.name}</h3>
                    
                    {airport.municipality && (
                      <p className="airport-location">
                        <MapPin size={14} style={{ display: 'inline', marginRight: '4px' }} />
                        {airport.municipality}
                      </p>
                    )}

                    <div className="airport-actions">
                      <button 
                        className="btn-secondary btn-small"
                        onClick={() => navigateToMap(airport.ident)}
                      >
                        <Map size={14} />
                        Map
                      </button>
                      <button 
                        className="btn-primary btn-small"
                        onClick={() => navigateToAirport(airport.ident)}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filteredAirports.length > 0 && (
              <div className="airports-count">
                Showing {filteredAirports.length} of {airports.length} airports
              </div>
            )}
          </div>
        )}

        {activeTab === 'regions' && (
          <div className="regions-section">
            <h2>Regions in {country.name}</h2>
            <div className="regions-grid">
              {regions.map(region => (
                <div 
                  key={region.id} 
                  className="region-card"
                  onClick={() => navigateToRegion(region.code)}
                >
                  <div className="region-code">{region.code}</div>
                  <div className="region-name">{region.name}</div>
                  <div className="region-view-more">View Details →</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'airlines' && (
          <div className="airlines-section">
            <h2>Airlines from {country.name}</h2>
            <div className="airlines-grid">
              {topAirlines.map(airline => (
                <div 
                  key={airline.id} 
                  className="airline-card"
                  onClick={() => navigateToAirline(airline.id)}
                >
                  <div className="airline-header">
                    <div className="airline-codes">
                      {airline.iataCode && <span className="code iata">{airline.iataCode}</span>}
                      {airline.icaoCode && <span className="code icao">{airline.icaoCode}</span>}
                    </div>
                    <span className="route-count">{airline.routeCount} routes</span>
                  </div>
                  <div className="airline-name">{airline.name}</div>
                  <div className="airline-view-more">View Details →</div>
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