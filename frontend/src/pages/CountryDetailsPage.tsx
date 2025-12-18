import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchRegionDetails } from '../lib/api';
import type { RegionDetailsResponse, RegionAirport } from '../types/airport';
import '../styles/region-details.css';

const RegionDetailsPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<RegionDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');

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

  if (loading) {
    return (
      <div className="region-details-page">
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
          ← Back
        </button>
        
        <div className="region-hero">
          <div className="region-icon-large">
            🗺️
          </div>
          <div className="region-info">
            <h1>{region.name}</h1>
            <div className="region-meta">
              <span className="meta-item">
                <strong>Code:</strong> {region.code}
              </span>
              <span className="meta-item">
                <strong>Country:</strong> {region.isoCountry}
              </span>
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
                📖 View on Wikipedia
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{statistics.total}</div>
          <div className="stat-label">Total Airports</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.scheduled}</div>
          <div className="stat-label">Scheduled Service</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.large}</div>
          <div className="stat-label">Large Airports</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.medium}</div>
          <div className="stat-label">Medium Airports</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{statistics.small}</div>
          <div className="stat-label">Small Airports</div>
        </div>
      </div>

      {/* Airports List */}
      <div className="airports-section">
        <div className="section-header">
          <h2>Airports in {region.name}</h2>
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
            {filteredAirports.map((airport: RegionAirport) => (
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
                  <p className="airport-location">📍 {airport.municipality}</p>
                )}

                <div className="airport-actions">
                  <button 
                    className="btn-secondary btn-small"
                    onClick={() => navigateToMap(airport.ident)}
                  >
                    🗺️ Map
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
            Showing {filteredAirports.length} of {data.airports.length} airports
          </div>
        )}
      </div>
    </div>
  );
};

export default RegionDetailsPage;