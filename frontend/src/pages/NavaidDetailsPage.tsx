import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchNavaidDetails } from '../lib/api';
import type { Navaid } from '../types/airport';
import '../styles/navaid-details.css';

// Icônes SVG pour les types de navaids
const NavaidTypeIcon: React.FC<{ type: string; size?: number }> = ({ type, size = 48 }) => {
  const upperType = type?.toUpperCase() || '';
  
  if (upperType.includes('VOR') || upperType === 'VORTAC') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="navaid-type-icon vor">
        <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
        <circle cx="12" cy="12" r="4" fill="var(--aviation-navy)"/>
        <circle cx="12" cy="12" r="2" fill="white"/>
      </svg>
    );
  }
  
  if (upperType.includes('NDB')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="navaid-type-icon ndb">
        <circle cx="12" cy="12" r="10" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
        <circle cx="12" cy="12" r="5" fill="var(--aviation-navy)"/>
        <circle cx="12" cy="12" r="2" fill="white"/>
      </svg>
    );
  }
  
  if (upperType === 'DME' || upperType === 'TACAN') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="navaid-type-icon dme">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
        <text x="12" y="16" textAnchor="middle" fill="var(--aviation-navy)" fontSize="12" fontWeight="bold">D</text>
      </svg>
    );
  }
  
  if (upperType === 'ILS' || upperType === 'LOC' || upperType === 'GS') {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="navaid-type-icon ils">
        <path d="M12,2 L22,20 L12,16 L2,20 Z" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
      </svg>
    );
  }
  
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="navaid-type-icon default">
      <polygon points="12,2 22,20 2,20" fill="currentColor" stroke="var(--aviation-navy)" strokeWidth="1"/>
    </svg>
  );
};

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

// Icône fréquence
const FrequencyIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M2 12h2l3-9 4 18 4-18 3 9h4"/>
  </svg>
);

// Icône altitude
const AltitudeIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2L2 22h20L12 2z"/>
    <line x1="12" y1="10" x2="12" y2="16"/>
  </svg>
);

// Icône localisation
const LocationIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
    <circle cx="12" cy="10" r="3"/>
  </svg>
);

// Icône puissance
const PowerIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);

// Icône aéroport
const AirportIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
  </svg>
);

const NavaidDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [navaid, setNavaid] = useState<Navaid | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const data = await fetchNavaidDetails(parseInt(id));
        setNavaid(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load navaid details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const formatFrequency = (khz: number | null): string => {
    if (!khz) return 'N/A';
    if (khz >= 108000 && khz <= 118000) {
      return `${(khz / 1000).toFixed(2)} MHz`;
    }
    return `${khz} kHz`;
  };

  const getNavaidTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      'VOR': 'VHF Omnidirectional Range',
      'VOR-DME': 'VOR with Distance Measuring Equipment',
      'VORTAC': 'VOR with Tactical Air Navigation',
      'NDB': 'Non-Directional Beacon',
      'NDB-DME': 'NDB with Distance Measuring Equipment',
      'DME': 'Distance Measuring Equipment',
      'TACAN': 'Tactical Air Navigation',
      'ILS': 'Instrument Landing System',
      'LOC': 'Localizer',
      'GS': 'Glide Slope',
    };
    return labels[type?.toUpperCase()] || type || 'Unknown';
  };

  const getNavaidColor = (type: string): string => {
    const colors: Record<string, string> = {
      'VOR': '#3b82f6',
      'VOR-DME': '#3b82f6',
      'VORTAC': '#3b82f6',
      'NDB': '#f59e0b',
      'NDB-DME': '#f59e0b',
      'DME': '#8b5cf6',
      'TACAN': '#ef4444',
      'ILS': '#22c55e',
      'LOC': '#22c55e',
      'GS': '#22c55e',
    };
    return colors[type?.toUpperCase()] || '#6b7280';
  };

  const getGoogleEarthUrl = (lat: number, lon: number): string => {
    return `https://earth.google.com/web/@${lat},${lon},1000a,5000d,35y,0h,0t,0r`;
  };

  const getGoogleMapsUrl = (lat: number, lon: number): string => {
    return `https://www.google.com/maps?q=${lat},${lon}&z=14&t=k`;
  };

  if (loading) {
    return (
      <div className="navaid-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading navaid details...</p>
        </div>
      </div>
    );
  }

  if (error || !navaid) {
    return (
      <div className="navaid-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Navaid not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            <BackIcon /> Go Back
          </button>
        </div>
      </div>
    );
  }

  const navaidColor = getNavaidColor(navaid.type);

  return (
    <div className="navaid-details-page">
      {/* Header */}
      <div className="navaid-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          <BackIcon />
          <span>Back</span>
        </button>
        
        <div className="navaid-hero" style={{ '--navaid-color': navaidColor } as React.CSSProperties}>
          <div className="navaid-icon-container">
            <NavaidTypeIcon type={navaid.type} size={64} />
          </div>
          <div className="navaid-title-info">
            <div className="navaid-ident">{navaid.ident}</div>
            <h1 className="navaid-name">{navaid.name}</h1>
            <div className="navaid-type-badge" style={{ backgroundColor: navaidColor }}>
              {navaid.type}
            </div>
          </div>
        </div>
      </div>

      {/* Type Description */}
      <div className="navaid-type-description">
        <p>{getNavaidTypeLabel(navaid.type)}</p>
      </div>

      {/* Main Info Cards */}
      <div className="navaid-info-grid">
        {/* Frequency Card */}
        <div className="info-card frequency-card">
          <div className="info-card-header">
            <FrequencyIcon />
            <span>Frequency</span>
          </div>
          <div className="info-card-value">{formatFrequency(navaid.frequencyKhz)}</div>
          {navaid.frequencyKhz && (
            <div className="info-card-secondary">
              {navaid.frequencyKhz.toLocaleString()} kHz
            </div>
          )}
        </div>

        {/* Elevation Card */}
        <div className="info-card elevation-card">
          <div className="info-card-header">
            <AltitudeIcon />
            <span>Elevation</span>
          </div>
          <div className="info-card-value">
            {navaid.elevationFt ? `${navaid.elevationFt.toLocaleString()} ft` : 'N/A'}
          </div>
          {navaid.elevationFt && (
            <div className="info-card-secondary">
              {Math.round(navaid.elevationFt * 0.3048)} m
            </div>
          )}
        </div>

        {/* Power Card */}
        {navaid.power && (
          <div className="info-card power-card">
            <div className="info-card-header">
              <PowerIcon />
              <span>Power</span>
            </div>
            <div className="info-card-value">{navaid.power}</div>
          </div>
        )}

        {/* Country Card */}
        <div className="info-card country-card">
          <div className="info-card-header">
            <LocationIcon />
            <span>Country</span>
          </div>
          <div className="info-card-value">{navaid.isoCountry}</div>
        </div>
      </div>

      {/* Coordinates Section */}
      <div className="coordinates-section">
        <h2>
          <LocationIcon />
          <span>Coordinates</span>
        </h2>
        <div className="coordinates-grid">
          <div className="coordinate-item">
            <span className="coordinate-label">Latitude</span>
            <span className="coordinate-value">{navaid.latitudeDeg.toFixed(6)}</span>
          </div>
          <div className="coordinate-item">
            <span className="coordinate-label">Longitude</span>
            <span className="coordinate-value">{navaid.longitudeDeg.toFixed(6)}</span>
          </div>
        </div>
      </div>

      {/* Associated Airport */}
      {navaid.associatedAirport && (
        <div className="associated-airport-section">
          <h2>
            <AirportIcon />
            <span>Associated Airport</span>
          </h2>
          <Link 
            to={`/airport/${navaid.associatedAirport}`}
            className="airport-link-card"
          >
            <div className="airport-link-content">
              <span className="airport-code">{navaid.associatedAirport}</span>
              <span className="view-text">View on map</span>
            </div>
            <ExternalLinkIcon />
          </Link>
        </div>
      )}

      {/* Actions */}
      <div className="actions-section">
        <h2>View Location</h2>
        <div className="actions-grid">
          <Link 
            to={`/?lat=${navaid.latitudeDeg}&lon=${navaid.longitudeDeg}&zoom=12`}
            className="action-button map-button"
          >
            <MapIcon />
            <span>View on Map</span>
          </Link>
          
          <a 
            href={getGoogleEarthUrl(navaid.latitudeDeg, navaid.longitudeDeg)}
            target="_blank"
            rel="noopener noreferrer"
            className="action-button earth-button"
          >
            <GoogleEarthIcon />
            <span>Google Earth</span>
            <ExternalLinkIcon />
          </a>
          
          <a 
            href={getGoogleMapsUrl(navaid.latitudeDeg, navaid.longitudeDeg)}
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
    </div>
  );
};

export default NavaidDetailsPage;
