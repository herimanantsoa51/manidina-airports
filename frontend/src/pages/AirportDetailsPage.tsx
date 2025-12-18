import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  fetchAirportDetails, 
  fetchGroupedDestinations, 
  fetchAirportComments 
} from '../lib/api';
import type { 
  AirportDetailsResponse, 
  GroupedDestination,
  AirportComment 
} from '../types/airport';
import '../styles/airport-details.css';

export const AirportDetailPage: React.FC = () => {
  const { ident } = useParams<{ ident: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<AirportDetailsResponse | null>(null);
  const [destinations, setDestinations] = useState<GroupedDestination[]>([]);
  const [comments, setComments] = useState<AirportComment[]>([]);

  useEffect(() => {
    const loadData = async () => {
      if (!ident) return;
      
      setLoading(true);
      setError(null);
      
      try {
        // Load airport details
        const airportData = await fetchAirportDetails(ident);
        setDetails(airportData);
        
        // Load destinations
        try {
          const destData = await fetchGroupedDestinations(ident, 200);
          setDestinations(destData.destinations || []);
        } catch (e) {
          console.warn('Destinations not available');
        }
        
        // Load comments
        try {
          const commentsData = await fetchAirportComments(ident, 50);
          setComments(commentsData || []);
        } catch (e) {
          console.warn('Comments not available');
        }
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load airport');
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, [ident]);

  const TYPE_LABELS: Record<string, string> = {
    large_airport: 'Large Airport',
    medium_airport: 'Medium Airport',
    small_airport: 'Small Airport',
    heliport: 'Heliport',
    seaplane_base: 'Seaplane Base',
    balloonport: 'Balloonport',
    closed_airport: 'Closed',
  };

  const CONTINENT_LABELS: Record<string, string> = {
    AF: 'Africa',
    AN: 'Antarctica',
    AS: 'Asia',
    EU: 'Europe',
    NA: 'North America',
    OC: 'Oceania',
    SA: 'South America',
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="airport-detail-loading">
        <div className="loading-content">
          <div className="spinner"></div>
          <p>Loading airport details...</p>
        </div>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="airport-detail-error">
        <div className="error-content">
          <div className="error-icon">✈️</div>
          <p>{error || 'Airport not found'}</p>
          <button className="btn-primary" onClick={() => navigate('/')}>
            Back to Map
          </button>
        </div>
      </div>
    );
  }

  const { airport, runways, frequencies, statistics } = details;

  return (
    <div className="airport-detail-page">
      {/* Header */}
      <header className="airport-header">
        <div className="header-container">
          <div className="header-content">
            <button 
              className="btn-back" 
              onClick={() => navigate('/')}
              title="Back to map"
            >
              ← Back
            </button>
            <div className="header-info">
              <h1>{airport.name}</h1>
              <div className="header-codes">
                {airport.iataCode && (
                  <span className="code code-iata">{airport.iataCode}</span>
                )}
                {airport.icaoCode && (
                  <span className="code code-icao">{airport.icaoCode}</span>
                )}
              </div>
            </div>
          </div>
          <div className="header-meta">
            <div className="meta-type">{TYPE_LABELS[airport.type] || airport.type}</div>
            <div className="meta-location">
              {airport.municipality && `${airport.municipality}, `}{airport.isoCountry}
            </div>
          </div>
        </div>
      </header>

      <div className="airport-content">
        {/* Quick Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-value">{statistics.outgoingRoutes}</div>
            <div className="stat-label">Departures</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{statistics.incomingRoutes}</div>
            <div className="stat-label">Arrivals</div>
          </div>
          <div className="stat-card stat-highlight">
            <div className="stat-value">{statistics.totalRoutes}</div>
            <div className="stat-label">Total Routes</div>
          </div>
        </div>

        <div className="detail-grid">
          {/* Main Content */}
          <div className="detail-main">
            {/* Airport Info */}
            <section className="detail-section">
              <div className="section-header">
                <h2>Airport Information</h2>
              </div>
              <div className="section-body">
                <div className="info-grid">
                  <div className="info-item">
                    <label>Type</label>
                    <span>{TYPE_LABELS[airport.type] || airport.type}</span>
                  </div>
                  {airport.municipality && (
                    <div className="info-item">
                      <label>City</label>
                      <span>{airport.municipality}</span>
                    </div>
                  )}
                  <div className="info-item info-item-clickable">
                    <label>Country</label>
                    <Link 
                      to={`/country/${airport.isoCountry}`}
                      className="info-link"
                      title={`View ${airport.isoCountry} details`}
                    >
                      <span>{airport.isoCountry}</span>
                      <span className="link-icon">→</span>
                    </Link>
                  </div>
                  {airport.isoRegion && (
                    <div className="info-item info-item-clickable">
                      <label>Region</label>
                      <Link 
                        to={`/region/${airport.isoRegion}`}
                        className="info-link"
                        title={`View ${airport.isoRegion} region details`}
                      >
                        <span>{airport.isoRegion}</span>
                        <span className="link-icon">→</span>
                      </Link>
                    </div>
                  )}
                  <div className="info-item">
                    <label>Continent</label>
                    <span>{CONTINENT_LABELS[airport.continent] || airport.continent}</span>
                  </div>
                  {airport.elevationFt !== null && (
                    <div className="info-item">
                      <label>Elevation</label>
                      <span>{airport.elevationFt.toLocaleString()} ft</span>
                    </div>
                  )}
                  <div className="info-item">
                    <label>Coordinates</label>
                    <span className="coord-value">
                      {airport.latitudeDeg.toFixed(4)}, {airport.longitudeDeg.toFixed(4)}
                    </span>
                  </div>
                  {airport.tzDatabase && (
                    <div className="info-item">
                      <label>Timezone</label>
                      <span>{airport.tzDatabase}</span>
                    </div>
                  )}
                </div>
              </div>
              {(airport.homeLink || airport.wikipediaLink) && (
                <div className="section-footer">
                  {airport.homeLink && (
                    <a href={airport.homeLink} target="_blank" rel="noopener noreferrer" className="link-btn">
                      Official Site
                    </a>
                  )}
                  {airport.wikipediaLink && (
                    <a href={airport.wikipediaLink} target="_blank" rel="noopener noreferrer" className="link-btn">
                      Wikipedia
                    </a>
                  )}
                  <a 
                    href={`https://earth.google.com/web/@${airport.latitudeDeg},${airport.longitudeDeg},1000a,5000d`}
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="link-btn"
                  >
                    Google Earth
                  </a>
                </div>
              )}
            </section>

            {/* Runways */}
            {runways.length > 0 && (
              <section className="detail-section">
                <div className="section-header">
                  <h2>Runways ({runways.length})</h2>
                </div>
                <div className="section-body">
                  <div className="runway-list">
                    {runways.map(rwy => (
                      <div 
                        key={rwy.id} 
                        className={`runway-item ${rwy.closed ? 'runway-closed' : ''}`}
                        onClick={() => navigate(`/runway/${rwy.id}`)}
                      >
                        <div className="runway-header">
                          <div className="runway-idents">
                            {rwy.leIdent} / {rwy.heIdent}
                          </div>
                          <div className="runway-badges">
                            {rwy.lighted && <span className="badge badge-lighted">Lighted</span>}
                            {rwy.closed && <span className="badge badge-closed">Closed</span>}
                          </div>
                        </div>
                        <div className="runway-details">
                          {rwy.lengthFt && (
                            <div className="runway-detail">
                              <span className="detail-label">Length:</span>
                              <span className="detail-value">{rwy.lengthFt.toLocaleString()} ft</span>
                            </div>
                          )}
                          {rwy.widthFt && (
                            <div className="runway-detail">
                              <span className="detail-label">Width:</span>
                              <span className="detail-value">{rwy.widthFt} ft</span>
                            </div>
                          )}
                          {rwy.surface && (
                            <div className="runway-detail">
                              <span className="detail-label">Surface:</span>
                              <span className="detail-value">{rwy.surface}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Frequencies */}
            {frequencies.length > 0 && (
              <section className="detail-section">
                <div className="section-header">
                  <h2>Frequencies ({frequencies.length})</h2>
                </div>
                <div className="section-body">
                  <div className="frequency-grid">
                    {frequencies.map(freq => (
                      <div key={freq.id} className="frequency-item">
                        <div className="freq-type">{freq.type}</div>
                        <div className="freq-value">{freq.frequencyMhz.toFixed(3)} MHz</div>
                        {freq.description && (
                          <div className="freq-description">{freq.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Comments */}
            <section className="detail-section">
              <div className="section-header">
                <h2>Community Comments ({comments.length})</h2>
              </div>
              <div className="comments-list">
                {comments.length === 0 ? (
                  <div className="empty-state">
                    <p>No comments yet for this airport</p>
                  </div>
                ) : (
                  comments.map(comment => (
                    <div key={comment.id} className="comment-item">
                      <div className="comment-header">
                        <div className="comment-author">
                          {comment.memberNickname && (
                            <div className="author-avatar">
                              {comment.memberNickname.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="author-info">
                            <div className="author-name">{comment.memberNickname}</div>
                            <div className="comment-date">{formatDate(comment.date)}</div>
                          </div>
                        </div>
                      </div>
                      {comment.subject && (
                        <div className="comment-subject">{comment.subject}</div>
                      )}
                      <div className="comment-body">{comment.body}</div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="detail-sidebar">
            <section className="detail-section">
              <div className="section-header">
                <h2>Destinations ({destinations.length})</h2>
              </div>
              <div className="destinations-list">
                {destinations.length === 0 ? (
                  <div className="empty-state">
                    <p>No destinations available</p>
                  </div>
                ) : (
                  destinations.map(dest => (
                    <div 
                      key={dest.id}
                      className="destination-item"
                      onClick={() => navigate(`/route/${ident}/${dest.ident}`)}
                    >
                      <div className="dest-codes">
                        {dest.iataCode && (
                          <span className="code code-primary">{dest.iataCode}</span>
                        )}
                        {dest.icaoCode && (
                          <span className="code code-secondary">{dest.icaoCode}</span>
                        )}
                      </div>
                      <div className="dest-name">{dest.name}</div>
                      {dest.city && (
                        <div className="dest-location">{dest.city}, {dest.country}</div>
                      )}
                      <div className="dest-stats">
                        <span>{dest.flightCount} route{dest.flightCount > 1 ? 's' : ''}</span>
                        <span className="stat-sep">•</span>
                        <span>{dest.airlineCount} airline{dest.airlineCount > 1 ? 's' : ''}</span>
                      </div>
                      <div className="dest-arrow">→</div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};