import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import type { Navaid, ClusterEntity } from '../../types/airport';

interface NavaidMarkerProps {
  navaid: Navaid;
  onClick?: (navaid: Navaid) => void;
  entity?: ClusterEntity;
}

// Couleurs par type de navaid
const getNavaidColor = (type: string): string => {
  switch (type?.toUpperCase()) {
    case 'VOR':
    case 'VOR-DME':
    case 'VORTAC':
      return '#3b82f6'; // Bleu
    case 'NDB':
    case 'NDB-DME':
      return '#f59e0b'; // Orange
    case 'DME':
      return '#8b5cf6'; // Violet
    case 'TACAN':
      return '#ef4444'; // Rouge
    case 'ILS':
    case 'LOC':
    case 'GS':
      return '#22c55e'; // Vert
    default:
      return '#6b7280'; // Gris
  }
};

// Icône SVG pour les navaids - Version plus grande
const getNavaidIcon = (type: string): string => {
  const color = getNavaidColor(type);
  const upperType = type?.toUpperCase() || '';
  
  // Icône hexagonale pour VOR
  if (upperType.includes('VOR') || upperType === 'VORTAC') {
    return `<svg viewBox="0 0 24 24" width="28" height="28">
      <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="12" cy="12" r="4" fill="white"/>
      <circle cx="12" cy="12" r="2" fill="${color}"/>
    </svg>`;
  }
  
  // Icône ronde pour NDB
  if (upperType.includes('NDB')) {
    return `<svg viewBox="0 0 24 24" width="26" height="26">
      <circle cx="12" cy="12" r="10" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="12" cy="12" r="5" fill="white"/>
      <circle cx="12" cy="12" r="2.5" fill="${color}"/>
    </svg>`;
  }
  
  // Icône carrée pour DME/TACAN
  if (upperType === 'DME' || upperType === 'TACAN') {
    return `<svg viewBox="0 0 24 24" width="26" height="26">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="${color}" stroke="white" stroke-width="2"/>
      <text x="12" y="16" text-anchor="middle" fill="white" font-size="11" font-weight="bold">D</text>
    </svg>`;
  }
  
  // Icône flèche pour ILS/LOC/GS
  if (upperType === 'ILS' || upperType === 'LOC' || upperType === 'GS') {
    return `<svg viewBox="0 0 24 24" width="26" height="26">
      <path d="M12,2 L22,20 L12,16 L2,20 Z" fill="${color}" stroke="white" stroke-width="2"/>
    </svg>`;
  }
  
  // Icône par défaut (triangle)
  return `<svg viewBox="0 0 24 24" width="24" height="24">
    <polygon points="12,2 22,20 2,20" fill="${color}" stroke="white" stroke-width="2"/>
  </svg>`;
};

export const NavaidMarker: React.FC<NavaidMarkerProps> = ({ navaid, onClick, entity }) => {
  const icon = L.divIcon({
    className: 'navaid-marker',
    html: `<div class="navaid-marker-container" style="
      display: flex; 
      align-items: center; 
      justify-content: center; 
      cursor: pointer;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
    ">
      ${getNavaidIcon(navaid.type)}
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

  const formatFrequency = (khz: number | null): string => {
    if (!khz) return 'N/A';
    if (khz >= 108000 && khz <= 118000) {
      // VOR/ILS frequency (MHz)
      return `${(khz / 1000).toFixed(2)} MHz`;
    }
    // NDB frequency (kHz)
    return `${khz} kHz`;
  };

  const getGoogleEarthUrl = (lat: number, lon: number): string => {
    return `https://earth.google.com/web/@${lat},${lon},1000a,5000d,35y,0h,0t,0r`;
  };

  const navaidColor = getNavaidColor(navaid.type);

  return (
    <Marker
      position={[navaid.latitudeDeg, navaid.longitudeDeg]}
      icon={icon}
      eventHandlers={{
        click: () => onClick?.(navaid),
      }}
      // @ts-ignore - Extension custom pour react-leaflet-cluster
      entity={entity}
    >
      <Popup className="navaid-popup" minWidth={240} maxWidth={300}>
        <div className="navaid-popup-content">
          <div className="navaid-popup-header" style={{ 
            borderLeft: `4px solid ${navaidColor}`,
            paddingLeft: '12px',
            marginBottom: '12px'
          }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#0a3d62' }}>
              {navaid.ident}
            </h3>
            <span style={{ 
              fontSize: '13px', 
              color: '#5a6c7a',
              display: 'block',
              marginTop: '2px'
            }}>
              {navaid.name}
            </span>
            <span style={{
              display: 'inline-block',
              marginTop: '6px',
              padding: '2px 8px',
              backgroundColor: navaidColor,
              color: 'white',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: '600'
            }}>
              {navaid.type}
            </span>
          </div>
          
          <div style={{ fontSize: '13px', lineHeight: '1.8', color: '#3d4f5f' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7a9ab5' }}>Frequency</span>
              <strong>{formatFrequency(navaid.frequencyKhz)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7a9ab5' }}>Country</span>
              <strong>{navaid.isoCountry}</strong>
            </div>
            {navaid.elevationFt && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#7a9ab5' }}>Elevation</span>
                <strong>{navaid.elevationFt.toLocaleString()} ft</strong>
              </div>
            )}
            {navaid.power && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#7a9ab5' }}>Power</span>
                <strong>{navaid.power}</strong>
              </div>
            )}
          </div>

          <div style={{ 
            marginTop: '12px', 
            paddingTop: '12px', 
            borderTop: '1px solid #e8eef3',
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap'
          }}>
            <Link 
              to={`/navaid/${navaid.id}`}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 12px',
                backgroundColor: '#0a3d62',
                color: 'white',
                borderRadius: '4px',
                textDecoration: 'none',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              View Details
            </Link>
            <a 
              href={getGoogleEarthUrl(navaid.latitudeDeg, navaid.longitudeDeg)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 12px',
                backgroundColor: 'white',
                color: '#4285f4',
                border: '1px solid #4285f4',
                borderRadius: '4px',
                textDecoration: 'none',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              Google Earth
            </a>
          </div>
        </div>
      </Popup>
    </Marker>
  );
};

export default NavaidMarker;
