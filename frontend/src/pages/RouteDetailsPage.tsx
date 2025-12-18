import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchRouteDetails, fetchAirportDetails } from '../lib/api';
import type { RouteDetailsResponse, AirportDetailsResponse, Runway, RouteOperator } from '../types/airport';
import '../styles/route-details.css';

const RouteDetailsPage: React.FC = () => {
  const { source, destination } = useParams<{ source: string; destination: string }>();
  const navigate = useNavigate();
  
  const [routeData, setRouteData] = useState<RouteDetailsResponse | null>(null);
  const [sourceAirport, setSourceAirport] = useState<AirportDetailsResponse | null>(null);
  const [destAirport, setDestAirport] = useState<AirportDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!source || !destination) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const [route, srcAirport, dstAirport] = await Promise.all([
          fetchRouteDetails(source, destination),
          fetchAirportDetails(source),
          fetchAirportDetails(destination)
        ]);
        
        setRouteData(route);
        setSourceAirport(srcAirport);
        setDestAirport(dstAirport);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load route details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [source, destination]);

  const getGoogleEarthUrl = (lat: number, lon: number) => {
    return `https://earth.google.com/web/@${lat},${lon},1000a,5000d,35y,0h,0t,0r`;
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  };

  const handleViewAirportDetails = (ident: string) => {
    navigate(`/airport/${ident}`);
  };

  const handleViewOnMap = () => {
    if (routeData) {
      const sourceCode = routeData.source.iataCode || routeData.source.ident;
      const destCode = routeData.destination.iataCode || routeData.destination.ident;
      navigate(`/?route=${sourceCode}-${destCode}&showLine=true`);
    }
  };

  if (loading) {
    return (
      <div className="route-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading route details...</p>
        </div>
      </div>
    );
  }

  if (error || !routeData) {
    return (
      <div className="route-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Route not found'}</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Back to Map
          </button>
        </div>
      </div>
    );
  }

  const distance = calculateDistance(
    routeData.source.latitude,
    routeData.source.longitude,
    routeData.destination.latitude,
    routeData.destination.longitude
  );

  return (
    <div className="route-details-page">
      {/* Header */}
      <div className="route-header">
        <div className="header-actions">
          <button className="btn-back" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <button className="btn-view-map" onClick={handleViewOnMap}>
            🗺️ View on Map
          </button>
        </div>
        <div className="route-title">
          <div 
            className="airport-badge source clickable"
            onClick={() => handleViewAirportDetails(routeData.source.ident)}
            title="Click to view airport details"
          >
            <span className="code">{routeData.source.iataCode || routeData.source.ident}</span>
            <span className="name">{routeData.source.city || routeData.source.name}</span>
          </div>
          <div className="route-arrow">
            <span className="arrow">✈</span>
            <span className="distance">{distance} km</span>
          </div>
          <div 
            className="airport-badge destination clickable"
            onClick={() => handleViewAirportDetails(routeData.destination.ident)}
            title="Click to view airport details"
          >
            <span className="code">{routeData.destination.iataCode || routeData.destination.ident}</span>
            <span className="name">{routeData.destination.city || routeData.destination.name}</span>
          </div>
        </div>
      </div>

      <div className="route-content">
        {/* Airports Info */}
        <div className="airports-section">
          {/* Source Airport */}
          <div className="airport-card">
            <div className="airport-card-header">
              <h3>Origin</h3>
              <button 
                className="btn-view-details"
                onClick={() => handleViewAirportDetails(routeData.source.ident)}
              >
                View Details
              </button>
            </div>
            <div className="airport-info">
              <div className="airport-name">{routeData.source.name}</div>
              <div className="airport-codes">
                {routeData.source.iataCode && <span className="code iata">{routeData.source.iataCode}</span>}
                {routeData.source.icaoCode && <span className="code icao">{routeData.source.icaoCode}</span>}
              </div>
              <div className="airport-location">
                {routeData.source.city && <span>{routeData.source.city}, </span>}
                <span>{routeData.source.country}</span>
              </div>
              <div className="airport-coords">
                <span>Lat: {routeData.source.latitude.toFixed(4)}°</span>
                <span>Lon: {routeData.source.longitude.toFixed(4)}°</span>
              </div>
              <a 
                href={getGoogleEarthUrl(routeData.source.latitude, routeData.source.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="google-earth-link"
              >
                View on Google Earth
              </a>
            </div>
            
            {sourceAirport && sourceAirport.runways.length > 0 && (
              <div className="runways-info">
                <h4>Runways ({sourceAirport.runways.length})</h4>
                <div className="runways-grid">
                  {sourceAirport.runways.slice(0, 4).map((rwy: Runway) => (
                    <div 
                      key={rwy.id} 
                      className={`runway-item ${rwy.closed ? 'closed' : ''}`}
                      onClick={() => navigate(`/runway/${rwy.id}`)}
                      style={{ cursor: 'pointer' }}
                      title="Click to view runway details"
                    >
                      <div className="runway-id">{rwy.leIdent}/{rwy.heIdent}</div>
                      <div className="runway-specs">
                        {rwy.lengthFt && <span>{rwy.lengthFt.toLocaleString()} ft</span>}
                        {rwy.surface && <span>{rwy.surface}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Destination Airport */}
          <div className="airport-card">
            <div className="airport-card-header">
              <h3>Destination</h3>
              <button 
                className="btn-view-details"
                onClick={() => handleViewAirportDetails(routeData.destination.ident)}
              >
                View Details
              </button>
            </div>
            <div className="airport-info">
              <div className="airport-name">{routeData.destination.name}</div>
              <div className="airport-codes">
                {routeData.destination.iataCode && <span className="code iata">{routeData.destination.iataCode}</span>}
                {routeData.destination.icaoCode && <span className="code icao">{routeData.destination.icaoCode}</span>}
              </div>
              <div className="airport-location">
                {routeData.destination.city && <span>{routeData.destination.city}, </span>}
                <span>{routeData.destination.country}</span>
              </div>
              <div className="airport-coords">
                <span>Lat: {routeData.destination.latitude.toFixed(4)}°</span>
                <span>Lon: {routeData.destination.longitude.toFixed(4)}°</span>
              </div>
              <a 
                href={getGoogleEarthUrl(routeData.destination.latitude, routeData.destination.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className="google-earth-link"
              >
                View on Google Earth
              </a>
            </div>
            
            {destAirport && destAirport.runways.length > 0 && (
              <div className="runways-info">
                <h4>Runways ({destAirport.runways.length})</h4>
                <div className="runways-grid">
                  {destAirport.runways.slice(0, 4).map((rwy: Runway) => (
                    <div 
                      key={rwy.id} 
                      className={`runway-item ${rwy.closed ? 'closed' : ''}`}
                      onClick={() => navigate(`/runway/${rwy.id}`)}
                      style={{ cursor: 'pointer' }}
                      title="Click to view runway details"
                    >
                      <div className="runway-id">{rwy.leIdent}/{rwy.heIdent}</div>
                      <div className="runway-specs">
                        {rwy.lengthFt && <span>{rwy.lengthFt.toLocaleString()} ft</span>}
                        {rwy.surface && <span>{rwy.surface}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Operators Section */}
        <div className="operators-section">
          <h3>Airlines Operating This Route ({routeData.operatorCount})</h3>
          
          {routeData.operators.length === 0 ? (
            <div className="empty-state">
              <p>No operator information available</p>
            </div>
          ) : (
            <div className="operators-grid">
              {routeData.operators.map((op: RouteOperator) => (
                <Link 
                  key={op.routeId} 
                  to={op.airlineId ? `/airline/${op.airlineId}` : '#'}
                  className={`operator-card ${op.airlineId ? 'clickable' : ''}`}
                >
                  <div className="operator-main">
                    <div className="airline-logo">
                      {op.airlineIata || op.airlineCode || '??'}
                    </div>
                    <div className="airline-details">
                      <span className="airline-name">{op.airlineName || 'Unknown Airline'}</span>
                      <span className="airline-codes-row">
                        {op.airlineIata && <span className="mini-code">IATA: {op.airlineIata}</span>}
                        {op.airlineIcao && <span className="mini-code">ICAO: {op.airlineIcao}</span>}
                      </span>
                      {op.callsign && <span className="callsign">Callsign: {op.callsign}</span>}
                    </div>
                  </div>
                  
                  <div className="operator-meta">
                    <div className="badges-row">
                      {op.stops === 0 && <span className="badge direct">Direct</span>}
                      {op.stops > 0 && <span className="badge stops">{op.stops} stop{op.stops > 1 ? 's' : ''}</span>}
                      {op.codeshare && <span className="badge codeshare">Codeshare</span>}
                      {op.routeType === 'roundtrip' && <span className="badge roundtrip">↔ Round Trip</span>}
                      {op.routeType === 'outbound_only' && <span className="badge outbound">→ Outbound Only</span>}
                    </div>
                    {op.airlineCountry && (
                      <span className="country-tag">{op.airlineCountry}</span>
                    )}
                  </div>

                  {(op.aircraftCodes || op.aircraftNames) && (
                    <div className="aircraft-row">
                      <span className="aircraft-label">Aircraft:</span>
                      <span className="aircraft-value">{op.aircraftCodes || op.aircraftNames}</span>
                    </div>
                  )}

                  {op.airlineId && (
                    <div className="view-more">
                      View airline details →
                    </div>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RouteDetailsPage;