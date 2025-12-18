import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchWaypointDetails } from '../lib/api';
import type { Waypoint } from '../types/airport';
import '../styles/waypoint-details.css';

// Icône Waypoint
const WaypointIcon: React.FC<{ size?: number }> = ({ size = 48 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} className="waypoint-type-icon">
    <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
    <circle cx="12" cy="12" r="3" fill="var(--aviation-navy)"/>
  </svg>
);

// Icône externe link
const ExternalLinkIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
    <polyline points="15 3 21 3 21 9"/>
    <line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

// Icône carte
const MapIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/>
    <line x1="8" y1="2" x2="8" y2="18"/>
    <line x1="16" y1="6" x2="16" y2="22"/>
  </svg>
);

// Icône Google Earth
const GoogleEarthIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
    <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5"/>
    <ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" strokeWidth="1.5"/>
    <line x1="12" y1="2" x2="12" y2="22" stroke="currentColor" strokeWidth="1.5"/>
  </svg>
);

// Icône retour
const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="19" y1="12" x2="5" y2="12"/>
    <polyline points="12 19 5 12 12 5"/>
  </svg>
);

// Icône localisation
const LocationIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>
);

// Icône globe/pays
const GlobeIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"/>
    <line x1="2" y1="12" x2="22" y2="12"/>
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);

// Icône identifiant
const IdentIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="4" width="18" height="16" rx="2"/>
    <line x1="7" y1="8" x2="17" y2="8"/>
    <line x1="7" y1="12" x2="13" y2="12"/>
  </svg>
);

// Icône navigation
const NavigationIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="3 11 22 2 13 21 11 13 3 11"/>
  </svg>
);

const WaypointDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [waypoint, setWaypoint] = useState<Waypoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const data = await fetchWaypointDetails(parseInt(id));
        setWaypoint(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load waypoint details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const getGoogleEarthUrl = (lat: number, lon: number): string => {
    return `https://earth.google.com/web/@${lat},${lon},1000a,5000d,35y,0h,0t,0r`;
  };

  const getGoogleMapsUrl = (lat: number, lon: number): string => {
    return `https://www.google.com/maps?q=${lat},${lon}&z=14&t=k`;
  };

  const formatCoordinate = (value: number, type: 'lat' | 'lon'): string => {
    const direction = type === 'lat' 
      ? (value >= 0 ? 'N' : 'S')
      : (value >= 0 ? 'E' : 'W');
    const absValue = Math.abs(value);
    const degrees = Math.floor(absValue);
    const minutes = Math.floor((absValue - degrees) * 60);
    const seconds = ((absValue - degrees - minutes / 60) * 3600).toFixed(2);
    return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
  };

  if (loading) {
    return (
      <div className="waypoint-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading waypoint details...</p>
        </div>
      </div>
    );
  }

  if (error || !waypoint) {
    return (
      <div className="waypoint-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Waypoint not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            <BackIcon /> Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="waypoint-details-page">
      {/* Header */}
      <div className="waypoint-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          <BackIcon />
          <span>Back</span>
        </button>
        
        <div className="waypoint-hero">
          <div className="waypoint-icon-container">
            <WaypointIcon size={72} />
          </div>
          <div className="waypoint-title-info">
            <div className="waypoint-label">Aviation Waypoint</div>
            <h1 className="waypoint-ident">{waypoint.ident}</h1>
            <div className="waypoint-country-badge">
              <GlobeIcon />
              <span>{waypoint.countryName || waypoint.countryCode}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="waypoint-description">
        <NavigationIcon />
        <p>
          This is a navigation waypoint used for aviation routing and flight planning.
          Waypoints are fixed geographical positions used to define air routes and instrument procedures.
        </p>
      </div>

      {/* Main Info Cards */}
      <div className="waypoint-info-grid">
        {/* Identifier Card */}
        <div className="info-card ident-card">
          <div className="info-card-header">
            <IdentIcon />
            <span>Identifier</span>
          </div>
          <div className="info-card-value">{waypoint.ident}</div>
          <div className="info-card-secondary">5-letter code</div>
        </div>

        {/* Country Card */}
        <div className="info-card country-card">
          <div className="info-card-header">
            <GlobeIcon />
            <span>Country</span>
          </div>
          <div className="info-card-value">{waypoint.countryName || 'Unknown'}</div>
          <div className="info-card-secondary">{waypoint.countryCode}</div>
        </div>
      </div>

      {/* Coordinates Section */}
      <div className="coordinates-section">
        <h2>
          <LocationIcon />
          <span>Coordinates</span>
        </h2>
        <div className="coordinates-content">
          <div className="coordinates-grid">
            <div className="coordinate-item">
              <span className="coordinate-label">Latitude</span>
              <span className="coordinate-value decimal">{waypoint.latitude.toFixed(6)}</span>
              <span className="coordinate-value dms">{formatCoordinate(waypoint.latitude, 'lat')}</span>
            </div>
            <div className="coordinate-item">
              <span className="coordinate-label">Longitude</span>
              <span className="coordinate-value decimal">{waypoint.longitude.toFixed(6)}</span>
              <span className="coordinate-value dms">{formatCoordinate(waypoint.longitude, 'lon')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="actions-section">
        <h2>View Location</h2>
        <div className="actions-grid">
          <Link 
            to={`/?lat=${waypoint.latitude}&lon=${waypoint.longitude}&zoom=12`}
            className="action-button map-button"
          >
            <MapIcon />
            <span>View on Map</span>
          </Link>
          
          <a 
            href={getGoogleEarthUrl(waypoint.latitude, waypoint.longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="action-button earth-button"
          >
            <GoogleEarthIcon />
            <span>Google Earth</span>
            <ExternalLinkIcon />
          </a>
          
          <a 
            href={getGoogleMapsUrl(waypoint.latitude, waypoint.longitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="action-button maps-button"
          >
            <LocationIcon />
            <span>Google Maps</span>
            <ExternalLinkIcon />
          </a>
        </div>
      </div>

      {/* Additional Info */}
      <div className="additional-info">
        <h2>About Waypoints</h2>
        <div className="info-content">
          <p>
            Aviation waypoints are predefined geographical locations used for air navigation.
            They are identified by five-letter codes (like this one: <strong>{waypoint.ident}</strong>)
            and are essential for:
          </p>
          <ul>
            <li>Defining airways and air routes</li>
            <li>Instrument approach procedures</li>
            <li>Standard departure and arrival routes</li>
            <li>Flight planning and navigation</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default WaypointDetailsPage;
