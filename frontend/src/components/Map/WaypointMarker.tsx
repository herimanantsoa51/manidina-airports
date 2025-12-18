import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import type { Waypoint, ClusterEntity } from '../../types/airport';

interface WaypointMarkerProps {
  waypoint: Waypoint;
  onClick?: (waypoint: Waypoint) => void;
  entity?: ClusterEntity;
}

// Icône SVG pour les waypoints (losange) - Version plus grande
const waypointIcon = `<svg viewBox="0 0 24 24" width="24" height="24">
  <polygon points="12,2 22,12 12,22 2,12" fill="#06b6d4" stroke="white" stroke-width="2"/>
  <circle cx="12" cy="12" r="3" fill="white"/>
</svg>`;

export const WaypointMarker: React.FC<WaypointMarkerProps> = ({ waypoint, onClick, entity }) => {
  const icon = L.divIcon({
    className: 'waypoint-marker',
    html: `<div class="waypoint-marker-container" style="
      display: flex; 
      align-items: center; 
      justify-content: center; 
      cursor: pointer;
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
    ">
      ${waypointIcon}
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const getGoogleEarthUrl = (lat: number, lon: number): string => {
    return `https://earth.google.com/web/@${lat},${lon},1000a,5000d,35y,0h,0t,0r`;
  };

  const formatCoordinate = (value: number, type: 'lat' | 'lon'): string => {
    const direction = type === 'lat' 
      ? (value >= 0 ? 'N' : 'S')
      : (value >= 0 ? 'E' : 'W');
    return `${Math.abs(value).toFixed(4)}° ${direction}`;
  };

  return (
    <Marker
      position={[waypoint.latitude, waypoint.longitude]}
      icon={icon}
      eventHandlers={{
        click: () => onClick?.(waypoint),
      }}
      // @ts-ignore - Extension custom pour react-leaflet-cluster
      entity={entity}
    >
      <Popup className="waypoint-popup" minWidth={220} maxWidth={280}>
        <div className="waypoint-popup-content">
          <div className="waypoint-popup-header" style={{ 
            borderLeft: '4px solid #06b6d4',
            paddingLeft: '12px',
            marginBottom: '12px'
          }}>
            <span style={{ 
              fontSize: '11px', 
              color: '#7a9ab5',
              display: 'block',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '2px'
            }}>
              Waypoint
            </span>
            <h3 style={{ 
              margin: 0, 
              fontSize: '20px', 
              fontWeight: 'bold', 
              color: '#0a3d62',
              fontFamily: 'monospace',
              letterSpacing: '1px'
            }}>
              {waypoint.ident}
            </h3>
          </div>
          
          <div style={{ fontSize: '13px', lineHeight: '1.8', color: '#3d4f5f' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7a9ab5' }}>Country</span>
              <strong>{waypoint.countryName || waypoint.countryCode}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7a9ab5' }}>Latitude</span>
              <strong style={{ fontFamily: 'monospace' }}>{formatCoordinate(waypoint.latitude, 'lat')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#7a9ab5' }}>Longitude</span>
              <strong style={{ fontFamily: 'monospace' }}>{formatCoordinate(waypoint.longitude, 'lon')}</strong>
            </div>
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
              to={`/waypoint/${waypoint.id}`}
              style={{
                flex: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 12px',
                backgroundColor: '#0891b2',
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
              href={getGoogleEarthUrl(waypoint.latitude, waypoint.longitude)}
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

export default WaypointMarker;
