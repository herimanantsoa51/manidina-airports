import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchAirlineDetails } from '../lib/api';
import type { AirlineDetailsResponse, AirlineRoute, AirlineAircraft } from '../types/airport';
import '../styles/airline-details.css';

type TabType = 'overview' | 'routes' | 'aircraft';

const AirlineDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<AirlineDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [routeFilter, setRouteFilter] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const airlineData = await fetchAirlineDetails(parseInt(id));
        setData(airlineData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load airline details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const navigateToAirportOnMap = (airportCode: string) => {
    navigate(`/?airport=${airportCode}&focus=true`);
  };

  const navigateToRouteOnMap = (route: AirlineRoute) => {
    navigate(`/?route=${route.sourceAirportCode}-${route.destinationAirportCode}&showLine=true`);
  };

  const filteredRoutes = data?.routes.filter(route => {
    if (!routeFilter) return true;
    const search = routeFilter.toLowerCase();
    return (
      route.sourceAirportCode.toLowerCase().includes(search) ||
      route.sourceAirportName.toLowerCase().includes(search) ||
      route.destinationAirportCode.toLowerCase().includes(search) ||
      route.destinationAirportName.toLowerCase().includes(search) ||
      route.sourceCity?.toLowerCase().includes(search) ||
      route.destinationCity?.toLowerCase().includes(search)
    );
  }) || [];

  if (loading) {
    return (
      <div className="airline-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading airline details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="airline-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Airline not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { airline, statistics, aircraft, topDestinations } = data;

  return (
    <div className="airline-details-page">
      {/* Header */}
      <div className="airline-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          ← Back
        </button>
        
        <div className="airline-hero">
          <div className="airline-logo-large">
            {airline.iataCode || airline.icaoCode || '??'}
          </div>
          <div className="airline-info-header">
            <h1>{airline.name}</h1>
            {airline.alias && <p className="alias">{airline.alias}</p>}
            <div className="airline-codes">
              {airline.iataCode && (
                <span className="code-badge iata">IATA: {airline.iataCode}</span>
              )}
              {airline.icaoCode && (
                <span className="code-badge icao">ICAO: {airline.icaoCode}</span>
              )}
            </div>
            <div className="airline-meta">
              {airline.callsign && (
                <span className="meta-item">Callsign: <strong>{airline.callsign}</strong></span>
              )}
              {airline.countryName && (
                <span className="meta-item">Country: <strong>{airline.countryName}</strong></span>
              )}
              <span className={`status-badge ${airline.active ? 'active' : 'inactive'}`}>
                {airline.active ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="airline-tabs">
        <button
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab ${activeTab === 'routes' ? 'active' : ''}`}
          onClick={() => setActiveTab('routes')}
        >
          Routes ({statistics.totalRoutes})
        </button>
        <button
          className={`tab ${activeTab === 'aircraft' ? 'active' : ''}`}
          onClick={() => setActiveTab('aircraft')}
        >
          Fleet ({statistics.aircraftTypes})
        </button>
      </div>

      {/* Content */}
      <div className="airline-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            {/* Statistics */}
            <div className="stats-section">
              <h2>Statistics</h2>
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-value">{statistics.totalRoutes}</span>
                  <span className="stat-label">Total Routes</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">{statistics.directRoutes}</span>
                  <span className="stat-label">Direct Flights</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">{statistics.airportsServed}</span>
                  <span className="stat-label">Airports Served</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">{statistics.countriesServed}</span>
                  <span className="stat-label">Countries</span>
                </div>
                <div className="stat-card">
                  <span className="stat-value">{statistics.aircraftTypes}</span>
                  <span className="stat-label">Aircraft Types</span>
                </div>
              </div>
            </div>

            {/* Top Destinations */}
            {topDestinations && topDestinations.length > 0 && (
              <div className="destinations-section">
                <h2>Top Destinations</h2>
                <div className="destinations-grid">
                  {topDestinations.slice(0, 10).map((dest, index) => (
                    <div 
                      key={dest.code} 
                      className="destination-item clickable"
                      onClick={() => navigateToAirportOnMap(dest.code)}
                      title="Click to view on map"
                    >
                      <span className="rank">#{index + 1}</span>
                      <span className="dest-code">{dest.code}</span>
                      <span className="dest-name">{dest.name}</span>
                      <span className="dest-count">{dest.count} routes</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Fleet Summary */}
            {aircraft && aircraft.length > 0 && (
              <div className="fleet-section">
                <h2>Fleet Overview</h2>
                <div className="fleet-grid">
                  {aircraft.slice(0, 8).map((ac: AirlineAircraft) => (
                    <Link 
                      key={ac.id} 
                      to={`/aircraft/${ac.id}`}
                      className="aircraft-card-small clickable"
                    >
                      <div className="aircraft-codes">
                        {ac.iataCode && <span className="ac-code">{ac.iataCode}</span>}
                        {ac.icaoCode && <span className="ac-code secondary">{ac.icaoCode}</span>}
                      </div>
                      <span className="aircraft-name">{ac.name}</span>
                      <span className="route-count">{ac.routeCount} routes</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'routes' && (
          <div className="routes-tab">
            <div className="routes-header">
              <input
                type="text"
                placeholder="Search routes by airport, city..."
                value={routeFilter}
                onChange={(e) => setRouteFilter(e.target.value)}
                className="route-search"
              />
              <span className="route-count-info">
                Showing {filteredRoutes.length} of {data.routes.length} routes
              </span>
            </div>

            <div className="routes-table-container">
              <table className="routes-table">
                <thead>
                  <tr>
                    <th>From</th>
                    <th>To</th>
                    <th>Type</th>
                    <th>Aircraft</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRoutes.map((route: AirlineRoute) => (
                    <tr key={route.routeId}>
                      <td>
                        <div 
                          className="airport-cell clickable"
                          onClick={() => navigateToAirportOnMap(route.sourceAirportCode)}
                          title="View on map"
                        >
                          <span className="airport-code">{route.sourceAirportCode}</span>
                          <span className="airport-name">{route.sourceAirportName}</span>
                          <span className="airport-location">
                            {route.sourceCity && `${route.sourceCity}, `}{route.sourceCountry}
                          </span>
                          <span className="map-hint">📍 View on map</span>
                        </div>
                      </td>
                      <td>
                        <div 
                          className="airport-cell clickable"
                          onClick={() => navigateToAirportOnMap(route.destinationAirportCode)}
                          title="View on map"
                        >
                          <span className="airport-code">{route.destinationAirportCode}</span>
                          <span className="airport-name">{route.destinationAirportName}</span>
                          <span className="airport-location">
                            {route.destinationCity && `${route.destinationCity}, `}{route.destinationCountry}
                          </span>
                          <span className="map-hint">📍 View on map</span>
                        </div>
                      </td>
                      <td>
                        <div className="route-type">
                          {route.stops === 0 ? (
                            <span className="badge direct">Direct</span>
                          ) : (
                            <span className="badge stops">{route.stops} stop{route.stops > 1 ? 's' : ''}</span>
                          )}
                          {route.codeshare && <span className="badge codeshare">CS</span>}
                        </div>
                      </td>
                      <td>
                        <span className="aircraft-codes-cell">
                          {route.aircraftCodes || '-'}
                        </span>
                      </td>
                      <td>
                        <div className="route-actions">
                          <button 
                            className="view-map-btn"
                            onClick={() => navigateToRouteOnMap(route)}
                            title="View route on map"
                          >
                            🗺️ Map
                          </button>
                          <Link 
                            to={`/route/${route.sourceAirportCode}/${route.destinationAirportCode}`}
                            className="view-route-btn"
                          >
                            Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'aircraft' && (
          <div className="aircraft-tab">
            <h2>Aircraft Fleet</h2>
            {aircraft.length === 0 ? (
              <div className="empty-state">
                <p>No aircraft information available</p>
              </div>
            ) : (
              <div className="aircraft-grid">
                {aircraft.map((ac: AirlineAircraft) => (
                  <Link 
                    key={ac.id} 
                    to={`/aircraft/${ac.id}`}
                    className="aircraft-card clickable"
                  >
                    <div className="aircraft-header">
                      <div className="aircraft-icon">✈</div>
                      <div className="aircraft-main-info">
                        <span className="aircraft-name">{ac.name}</span>
                        <div className="aircraft-codes-row">
                          {ac.iataCode && (
                            <span className="code-tag">IATA: {ac.iataCode}</span>
                          )}
                          {ac.icaoCode && (
                            <span className="code-tag">ICAO: {ac.icaoCode}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="aircraft-stats">
                      <div className="stat">
                        <span className="stat-number">{ac.routeCount}</span>
                        <span className="stat-text">Routes using this aircraft</span>
                      </div>
                    </div>
                    <div className="aircraft-view-more">
                      View details →
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AirlineDetailsPage;