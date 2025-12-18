import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plane, 
  Building2, 
  Globe2, 
  MapPin,
  TrendingUp,
  Search
} from 'lucide-react';
import { fetchAircraftDetails } from '../lib/api';
import type { AircraftDetailsResponse, AircraftRoute } from '../types/airport';
import '../styles/aircraft-details.css';

type TabType = 'overview' | 'routes' | 'airlines';

const AircraftDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<AircraftDetailsResponse | null>(null);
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
        const aircraftData = await fetchAircraftDetails(parseInt(id));
        console.log(aircraftData);
        setData(aircraftData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load aircraft details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const navigateToAirport = (airportCode: string) => {
    navigate(`/airport/${airportCode}`);
  };

  const navigateToRoute = (route: AircraftRoute) => {
    navigate(`/route/${route.sourceCode}/${route.destinationCode}`);
  };

  const navigateToAirline = (airlineId: number) => {
    // Trouver l'ID de la compagnie à partir des données
    // const airline = data?.topAirlines.find(a => a.code === airlineCode);
   
      navigate(`/airline/${airlineId}`);
    
  };

  const filteredRoutes = data?.routes.filter(route => {
    if (!routeFilter) return true;
    const search = routeFilter.toLowerCase();
    return (
      route.sourceCode.toLowerCase().includes(search) ||
      route.sourceName.toLowerCase().includes(search) ||
      route.destinationCode.toLowerCase().includes(search) ||
      route.destinationName.toLowerCase().includes(search) ||
      route.sourceCity?.toLowerCase().includes(search) ||
      route.destinationCity?.toLowerCase().includes(search) ||
      route.airlineName?.toLowerCase().includes(search) ||
      route.airlineCode.toLowerCase().includes(search)
    );
  }) || [];

  if (loading) {
    return (
      <div className="aircraft-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading aircraft details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="aircraft-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Aircraft not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { aircraft, statistics, topAirlines } = data;

  return (
    <div className="aircraft-details-page">
      <div className="aircraft-container">
        {/* Header */}
        <div className="aircraft-header">
          <button className="btn-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            Back
          </button>
          
          <div className="aircraft-hero">
            <div className="aircraft-icon-large">
              <Plane size={48} />
            </div>
            <div className="aircraft-info">
              <h1>{aircraft.name}</h1>
              <div className="aircraft-codes">
                {aircraft.iataCode && (
                  <span className="code-badge iata">IATA: {aircraft.iataCode}</span>
                )}
                {aircraft.icaoCode && (
                  <span className="code-badge icao">ICAO: {aircraft.icaoCode}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">
              <TrendingUp size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.totalRoutes.toLocaleString()}</div>
              <div className="stat-label">Total Routes</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Building2 size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.airlinesUsing.toLocaleString()}</div>
              <div className="stat-label">Airlines Using</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <Globe2 size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.countriesServed.toLocaleString()}</div>
              <div className="stat-label">Countries Served</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">
              <MapPin size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{statistics.airportsServed.toLocaleString()}</div>
              <div className="stat-label">Airports Served</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs-container">
          <div className="tabs">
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
              Routes ({data.routes.length})
            </button>
            <button 
              className={`tab ${activeTab === 'airlines' ? 'active' : ''}`}
              onClick={() => setActiveTab('airlines')}
            >
              Airlines ({topAirlines.length})
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {activeTab === 'overview' && (
            <div className="overview-section">
              <div className="info-card">
                <h3>Aircraft Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">Name</span>
                    <span className="info-value">{aircraft.name}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">IATA Code</span>
                    <span className="info-value">{aircraft.iataCode || 'N/A'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">ICAO Code</span>
                    <span className="info-value">{aircraft.icaoCode || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {topAirlines.length > 0 && (
                <div className="info-card">
                  <h3>Top Airlines Using This Aircraft</h3>
                  <div className="top-list">
                    {topAirlines.slice(0, 10).map((airline, index) => (
                      <div 
                        key={index} 
                        className="top-item clickable"
                        onClick={() => navigateToAirline(airline.id)}
                      >
                        <span className="rank">#{index + 1}</span>
                        <div className="airline-info">
                          <span className="name">{airline.name || airline.code}</span>
                          <span className="code-small">{airline.code}</span>
                        </div>
                        <span className="count">{airline.count} routes</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'routes' && (
            <div className="routes-section">
              <div className="routes-toolbar">
                <div className="search-input-wrapper">
                  <Search size={16} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Filter routes by airport, city, or airline..."
                    value={routeFilter}
                    onChange={(e) => setRouteFilter(e.target.value)}
                    className="routes-filter-input"
                  />
                </div>
                <span className="routes-count">
                  Showing {filteredRoutes.length} of {data.routes.length} routes
                </span>
              </div>

              <div className="routes-table-container">
                <table className="routes-table">
                  <thead>
                    <tr>
                      <th>Airline</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Stops</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRoutes.slice(0, 100).map((route, index) => (
                      <tr key={index}>
                        <td>
                          <div 
                            className="airline-cell clickable"
                            onClick={() => navigateToAirline(route.airlineId)}
                          >
                            <span className="airline-name">
                              {route.airlineName || route.airlineCode}
                            </span>
                            <span className="airline-code">{route.airlineCode}</span>
                          </div>
                        </td>
                        <td>
                          <div 
                            className="airport-cell clickable"
                            onClick={() => navigateToAirport(route.sourceCode)}
                          >
                            <span className="airport-code">{route.sourceCode}</span>
                            <span className="airport-name">{route.sourceName}</span>
                            {route.sourceCity && (
                              <span className="airport-city">{route.sourceCity}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div 
                            className="airport-cell clickable"
                            onClick={() => navigateToAirport(route.destinationCode)}
                          >
                            <span className="airport-code">{route.destinationCode}</span>
                            <span className="airport-name">{route.destinationName}</span>
                            {route.destinationCity && (
                              <span className="airport-city">{route.destinationCity}</span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`stops-badge ${route.stops === 0 ? 'direct' : ''}`}>
                            {route.stops === 0 ? 'Direct' : `${route.stops} stop${route.stops > 1 ? 's' : ''}`}
                          </span>
                        </td>
                        <td>
                          <button 
                            className="btn-icon"
                            onClick={() => navigateToRoute(route)}
                            title="View route details"
                          >
                            <Plane size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredRoutes.length > 100 && (
                  <div className="table-footer">
                    Showing first 100 routes. Use filter to narrow results.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'airlines' && (
            <div className="airlines-section">
              <div className="airlines-grid">
                {topAirlines.map((airline, index) => (
                  <div 
                    key={index} 
                    className="airline-card clickable"
                    onClick={() => navigateToAirline(airline.id)}
                  >
                    <div className="airline-card-header">
                      <span className="airline-code-badge">{airline.code}</span>
                      <span className="route-count">{airline.count} routes</span>
                    </div>
                    <div className="airline-card-body">
                      <span className="airline-name">{airline.name || 'Unknown Airline'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AircraftDetailsPage;