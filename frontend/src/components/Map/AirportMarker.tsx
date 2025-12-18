import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import type { AirportLight, ClusterEntity } from '../../types/airport';

interface AirportMarkerProps {
  airport: AirportLight;
  onViewDetails: (ident: string) => void;
  entity?: ClusterEntity;
}

// Icône simple par défaut
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

export const AirportMarker: React.FC<AirportMarkerProps> = React.memo(({ 
  airport, 
  onViewDetails,
  entity
}) => {
  return (
    <Marker 
      position={[airport.lat, airport.lon]}
      icon={defaultIcon}
      // IMPORTANT : Passer l'objet airport pour que le clustering puisse l'utiliser
      // @ts-ignore - Extension custom pour react-leaflet-cluster
      airport={airport}
      // @ts-ignore - Extension custom pour react-leaflet-cluster
      entity={entity}
    >
      <Popup maxWidth={300}>
        <div className="airport-popup">
          <h3>{airport.name}</h3>
          
          <div className="airport-codes">
            {airport.iataCode && (
              <span className="code iata">{airport.iataCode}</span>
            )}
            {airport.icaoCode && (
              <span className="code icao">{airport.icaoCode}</span>
            )}
          </div>

          <div className="airport-info">
            <p><strong>Type:</strong> {airport.type.replace(/_/g, ' ')}</p>
            <p><strong>Country:</strong> {airport.country}</p>
            <p><strong>Coordinates:</strong> {airport.lat.toFixed(4)}, {airport.lon.toFixed(4)}</p>
          </div>

          <button 
            className="btn-details"
            onClick={() => onViewDetails(airport.ident)}
          >
            View Details
          </button>
        </div>
      </Popup>
    </Marker>
  );
});