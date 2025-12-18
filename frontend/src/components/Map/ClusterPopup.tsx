import React from 'react';
import type { ClusterEntity } from '../../types/airport';

interface ClusterPopupProps {
  entities: ClusterEntity[];
  onSelectEntity: (entity: ClusterEntity) => void;
}

// Icône avion SVG pour le header
const PlaneIcon = () => (
  <svg 
    width="18" 
    height="18" 
    viewBox="0 0 24 24" 
    fill="currentColor"
    className="plane-icon"
  >
    <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
  </svg>
);

// Indicateur de type d'entité
const EntityTypeIndicator: React.FC<{ entity: ClusterEntity }> = ({ entity }) => {
  const getTypeClass = () => {
    if (entity.type === 'airport') {
      switch (entity.airportType) {
        case 'large_airport': return 'type-large';
        case 'medium_airport': return 'type-medium';
        case 'small_airport': return 'type-small';
        case 'heliport': return 'type-heliport';
        case 'seaplane_base': return 'type-seaplane';
        default: return 'type-other';
      }
    } else if (entity.type === 'navaid') {
      return 'type-navaid';
    } else {
      return 'type-waypoint';
    }
  };

  const getTypeLabel = () => {
    if (entity.type === 'airport') {
      return entity.airportType?.replace(/_/g, ' ') || 'airport';
    } else if (entity.type === 'navaid') {
      return entity.navaidType || 'navaid';
    } else {
      return 'waypoint';
    }
  };

  const getIcon = () => {
    if (entity.type === 'navaid') {
      return '📡';
    } else if (entity.type === 'waypoint') {
      return '◆';
    }
    return '';
  };

  return (
    <span className={`type-indicator ${getTypeClass()}`}>
      <span className="type-dot"></span>
      {getIcon()} {getTypeLabel()}
    </span>
  );
};

export const ClusterPopup: React.FC<ClusterPopupProps> = ({ 
  entities, 
  onSelectEntity 
}) => {
  const airportCount = entities.filter(e => e.type === 'airport').length;
  const navaidCount = entities.filter(e => e.type === 'navaid').length;
  const waypointCount = entities.filter(e => e.type === 'waypoint').length;

  const getTitle = () => {
    const parts = [];
    if (airportCount > 0) parts.push(`${airportCount} Airport${airportCount > 1 ? 's' : ''}`);
    if (navaidCount > 0) parts.push(`${navaidCount} Navaid${navaidCount > 1 ? 's' : ''}`);
    if (waypointCount > 0) parts.push(`${waypointCount} Waypoint${waypointCount > 1 ? 's' : ''}`);
    return parts.join(', ') || 'Entities';
  };

  return (
    <div className="cluster-popup">
      <div className="cluster-popup-header">
        <div className="header-content">
          <PlaneIcon />
          <h3>{getTitle()} in this area</h3>
        </div>
        <div className="header-line"></div>
      </div>
      
      <div className="cluster-popup-list">
        {entities.map((entity, index) => (
          <div 
            key={`${entity.type}-${entity.id}`}
            className="cluster-popup-item"
            data-entity-index={index}
            onClick={() => onSelectEntity(entity)}
          >
            <div className="item-accent"></div>
            <div className="item-content">
              <div className="airport-info-row">
                <div className="airport-name" title={entity.name}>
                  {entity.name}
                </div>
                <div className="airport-codes">
                  {entity.type === 'airport' && (
                    <>
                      {entity.iataCode && (
                        <span className="code iata">{entity.iataCode}</span>
                      )}
                      {entity.icaoCode && (
                        <span className="code icao">{entity.icaoCode}</span>
                      )}
                      {!entity.iataCode && !entity.icaoCode && (
                        <span className="code ident">{entity.ident}</span>
                      )}
                    </>
                  )}
                  {entity.type === 'navaid' && (
                    <span className="code navaid">{entity.ident}</span>
                  )}
                  {entity.type === 'waypoint' && (
                    <span className="code waypoint">{entity.ident}</span>
                  )}
                </div>
              </div>
              <div className="airport-meta">
                <EntityTypeIndicator entity={entity} />
                <span className="country-tag">
                  {entity.country || entity.countryCode || 'N/A'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="cluster-popup-footer">
        <span className="footer-text">Select an item to view details</span>
      </div>
    </div>
  );
};