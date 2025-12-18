import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { MapContainer, TileLayer, useMapEvents, Polyline, useMap, Marker, Popup } from 'react-leaflet';
import { useSearchParams, useNavigate } from 'react-router-dom';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import ReactDOMServer from 'react-dom/server';
import { useAirports } from '../hooks/useAirports';
import { AirportMarker } from '../components/Map/AirportMarker';
import { NavaidMarker } from '../components/Map/NavaidMarker';
import { WaypointMarker } from '../components/Map/WaypointMarker';
import { ClusterPopup } from '../components/Map/ClusterPopup';
import { MAP_CONFIG, TILES_URL, API_BASE_URL } from '../lib/constants';
import { fetchNavaids, fetchWaypoints } from '../lib/api';
import type { MapBounds, Navaid, Waypoint, ClusterEntity } from '../types/airport';
import 'leaflet/dist/leaflet.css';
import '../styles/map.css';
import '../styles/cluster-popup.css';

// Interface pour les données de route
interface RouteLineData {
  source: { lat: number; lon: number; code: string; name: string };
  destination: { lat: number; lon: number; code: string; name: string };
}

// Composant pour détecter les changements de viewport
interface MapEventHandlerProps {
  onBoundsChange: (bounds: MapBounds) => void;
  onZoomChange: (zoom: number) => void;
}

const MapEventHandler: React.FC<MapEventHandlerProps> = ({ 
  onBoundsChange, 
  onZoomChange 
}) => {
  const map = useMapEvents({
    moveend: () => {
      const bounds = map.getBounds();
      onBoundsChange({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest()
      });
    },
    zoomend: () => {
      onZoomChange(map.getZoom());
    }
  });
  return null;
};

// Composant pour centrer la carte sur un point
interface MapCenterProps {
  center: [number, number] | null;
  zoom?: number;
}

const MapCenter: React.FC<MapCenterProps> = ({ center, zoom }) => {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || 10, { animate: true });
    }
  }, [center, zoom, map]);
  
  return null;
};

// Composant pour afficher la ligne de route
interface RouteLineProps {
  routeData: RouteLineData | null;
}

const RouteLine: React.FC<RouteLineProps> = ({ routeData }) => {
  const map = useMap();
  
  useEffect(() => {
    if (routeData) {
      // Ajuster la vue pour montrer les deux aéroports
      const bounds = L.latLngBounds(
        [routeData.source.lat, routeData.source.lon],
        [routeData.destination.lat, routeData.destination.lon]
      );
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [routeData, map]);
  
  if (!routeData) return null;
  
  const positions: [number, number][] = [
    [routeData.source.lat, routeData.source.lon],
    [routeData.destination.lat, routeData.destination.lon]
  ];
  
  return (
    <>
      <Polyline
        positions={positions}
        pathOptions={{
          color: '#0ea5e9',
          weight: 3,
          opacity: 0.8,
          dashArray: '10, 5'
        }}
      />
      {/* Marqueurs pour source et destination */}
      <RouteMarker 
        position={[routeData.source.lat, routeData.source.lon]}
        code={routeData.source.code}
        name={routeData.source.name}
        type="source"
      />
      <RouteMarker 
        position={[routeData.destination.lat, routeData.destination.lon]}
        code={routeData.destination.code}
        name={routeData.destination.name}
        type="destination"
      />
    </>
  );
};

// Marqueur spécial pour les routes
interface RouteMarkerProps {
  position: [number, number];
  code: string;
  name: string;
  type: 'source' | 'destination';
}

const RouteMarker: React.FC<RouteMarkerProps> = ({ position, code, name, type }) => {
  const color = type === 'source' ? '#22c55e' : '#ef4444';
  const icon = L.divIcon({
    className: 'route-marker',
    html: `<div style="
      background: ${color};
      color: white;
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 12px;
      white-space: nowrap;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    ">${code}</div>`,
    iconSize: [40, 20],
    iconAnchor: [20, 10]
  });
  
  return (
    <Marker position={position} icon={icon}>
      <Popup>
        <strong>{code}</strong><br/>
        {name}<br/>
        <em>{type === 'source' ? 'Departure' : 'Arrival'}</em>
      </Popup>
    </Marker>
  );
};

export const MapView: React.FC = () => {
  const mapRef = useRef<L.Map | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // État pour le centrage sur un aéroport depuis l'URL
  const [focusCenter, setFocusCenter] = useState<[number, number] | null>(null);
  
  // État pour la ligne de route
  const [routeLineData, setRouteLineData] = useState<RouteLineData | null>(null);
  
  // États pour les navaids et waypoints
  const [navaids, setNavaids] = useState<Navaid[]>([]);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [showNavaids, setShowNavaids] = useState<boolean>(true);
  const [showWaypoints, setShowWaypoints] = useState<boolean>(true);
  const [loadingNavaids, setLoadingNavaids] = useState<boolean>(false);
  const [loadingWaypoints, setLoadingWaypoints] = useState<boolean>(false);

  const { 
    airports, 
    loading, 
    error, 
    filters, 
    setFilters, 
    loadAirportsDebounced, 
    count 
  } = useAirports({
    initialFilters: {
      types: [],
      country: null,
    },
    autoLoad: false
  });

  const [currentZoom, setCurrentZoom] = useState<number>(MAP_CONFIG.DEFAULT_ZOOM);
  const [currentBounds, setCurrentBounds] = useState<MapBounds | null>(null);
  const isInitialLoad = useRef(true);
  const [displayLimit, setDisplayLimit] = useState<number>(1000);

  // Gérer les paramètres d'URL pour airport et route
  useEffect(() => {
    const airportCode = searchParams.get('airport');
    const routeParam = searchParams.get('route');
    
    if (airportCode) {
      // Charger les données de l'aéroport et centrer la carte
      fetchAirportByCode(airportCode);
    }
    
    if (routeParam) {
      // Format: SOURCE-DESTINATION (ex: CDG-JFK)
      const [source, destination] = routeParam.split('-');
      if (source && destination) {
        fetchRouteAirports(source, destination);
      }
    }
  }, [searchParams]);

  // Fonction pour récupérer un aéroport par son code
  const fetchAirportByCode = async (code: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/airports/${code}`);
      if (response.ok) {
        const data = await response.json();
        const airport = data.airport;
        if (airport && airport.latitudeDeg && airport.longitudeDeg) {
          setFocusCenter([airport.latitudeDeg, airport.longitudeDeg]);
          // Navigation vers la page de détails
          navigate(`/airport/${airport.ident}`);
          // Nettoyer les paramètres d'URL après utilisation
          searchParams.delete('airport');
          searchParams.delete('focus');
          setSearchParams(searchParams, { replace: true });
        }
      }
    } catch (err) {
      console.error('Error fetching airport:', err);
    }
  };

  // Fonction pour récupérer les deux aéroports d'une route
  const fetchRouteAirports = async (sourceCode: string, destCode: string) => {
    try {
      const [sourceRes, destRes] = await Promise.all([
        fetch(`${API_BASE_URL}/airports/${sourceCode}`),
        fetch(`${API_BASE_URL}/airports/${destCode}`)
      ]);
      
      if (sourceRes.ok && destRes.ok) {
        const [sourceData, destData] = await Promise.all([
          sourceRes.json(),
          destRes.json()
        ]);
        
        const source = sourceData.airport;
        const dest = destData.airport;
        
        if (source && source.latitudeDeg && dest && dest.latitudeDeg) {
          setRouteLineData({
            source: { 
              lat: source.latitudeDeg, 
              lon: source.longitudeDeg, 
              code: source.iataCode || source.icaoCode || sourceCode, 
              name: source.name 
            },
            destination: { 
              lat: dest.latitudeDeg, 
              lon: dest.longitudeDeg, 
              code: dest.iataCode || dest.icaoCode || destCode, 
              name: dest.name 
            }
          });
          
          // Nettoyer les paramètres d'URL après utilisation
          searchParams.delete('route');
          searchParams.delete('showLine');
          setSearchParams(searchParams, { replace: true });
        }
      }
    } catch (err) {
      console.error('Error fetching route airports:', err);
    }
  };

  // Fermer l'affichage de la route
  const handleCloseRoute = useCallback(() => {
    setRouteLineData(null);
  }, []);

  // Charger les navaids quand le zoom est suffisant (>= 6)
  const loadNavaids = useCallback(async (bounds: MapBounds) => {
    if (currentZoom < 6 || !showNavaids) {
      setNavaids([]);
      return;
    }
    
    setLoadingNavaids(true);
    try {
      const data = await fetchNavaids({
        minLat: bounds.south,
        maxLat: bounds.north,
        minLon: bounds.west,
        maxLon: bounds.east,
        limit: 300
      });
      setNavaids(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading navaids:', err);
      setNavaids([]);
    } finally {
      setLoadingNavaids(false);
    }
  }, [currentZoom, showNavaids]);

  // Charger les waypoints quand le zoom est suffisant (>= 7)
  const loadWaypoints = useCallback(async (bounds: MapBounds) => {
    if (currentZoom < 7 || !showWaypoints) {
      setWaypoints([]);
      return;
    }
    
    setLoadingWaypoints(true);
    try {
      const data = await fetchWaypoints({
        minLat: bounds.south,
        maxLat: bounds.north,
        minLon: bounds.west,
        maxLon: bounds.east,
        limit: 300
      });
      setWaypoints(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading waypoints:', err);
      setWaypoints([]);
    } finally {
      setLoadingWaypoints(false);
    }
  }, [currentZoom, showWaypoints]);

  // Charger navaids et waypoints quand les bounds changent
  useEffect(() => {
    if (currentBounds) {
      loadNavaids(currentBounds);
      loadWaypoints(currentBounds);
    }
  }, [currentBounds, currentZoom, showNavaids, showWaypoints]);

  // Chargement initial au montage
  useEffect(() => {
    if (isInitialLoad.current) {
      loadAirportsDebounced(undefined, 0);
      isInitialLoad.current = false;
    }
  }, []);

  // Calcul dynamique du nombre d'aéroports à afficher selon le zoom
  const getDisplayLimit = useCallback((zoom: number): number => {
    if (zoom < 3) return 500;
    if (zoom < 5) return 1500;
    if (zoom < 7) return 3000;
    if (zoom < 9) return 5000;
    return 10000;
  }, []);

  // Filtrage intelligent avec limite adaptative
  const filteredAirports = useMemo(() => {
    let filtered = airports;
    
    if (currentZoom < 4) {
      filtered = filtered.filter(a => a.type === 'large_airport');
    } else if (currentZoom < 6) {
      filtered = filtered.filter(a => 
        a.type === 'large_airport' || a.type === 'medium_airport'
      );
    } else if (currentZoom < 8) {
      filtered = filtered.filter(a => 
        a.type === 'large_airport' || 
        a.type === 'medium_airport' || 
        a.type === 'small_airport'
      );
    }
    
    if (filtered.length > displayLimit && currentBounds) {
      const centerLat = (currentBounds.north + currentBounds.south) / 2;
      const centerLon = (currentBounds.east + currentBounds.west) / 2;
      
      filtered = filtered
        .map(airport => ({
          airport,
          distance: Math.sqrt(
            Math.pow(airport.lat - centerLat, 2) + 
            Math.pow(airport.lon - centerLon, 2)
          )
        }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, displayLimit)
        .map(item => item.airport);
    } else {
      filtered = filtered.slice(0, displayLimit);
    }
    
    return filtered;
  }, [airports, currentZoom, displayLimit, currentBounds]);

  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    setCurrentBounds(bounds);
    loadAirportsDebounced(bounds, 600);
  }, [loadAirportsDebounced]);

  const handleZoomChange = useCallback((zoom: number) => {
    setCurrentZoom(zoom);
    const newLimit = getDisplayLimit(zoom);
    setDisplayLimit(newLimit);
  }, [getDisplayLimit]);

  // Navigation vers la page de détails de l'aéroport
  const handleViewDetails = useCallback((ident: string) => {
    navigate(`/airport/${ident}`);
  }, [navigate]);

  const handleRefresh = useCallback(() => {
    if (currentBounds) {
      loadAirportsDebounced(currentBounds, 0);
    }
  }, [loadAirportsDebounced, currentBounds]);

  useEffect(() => {
    if (!isInitialLoad.current && currentBounds) {
      loadAirportsDebounced(currentBounds, 200);
    }
  }, [filters.types, filters.country]);

  const createClusterCustomIcon = useCallback((cluster: L.MarkerCluster) => {
    const count = cluster.getChildCount();
    let className = 'marker-cluster-';
    
    if (count < 10) {
      className += 'small';
    } else if (count < 100) {
      className += 'medium';
    } else {
      className += 'large';
    }

    return L.divIcon({
      html: `<div><span>${count}</span></div>`,
      className: `marker-cluster ${className}`,
      iconSize: L.point(40, 40)
    });
  }, []);

  const handleClusterClick = useCallback((cluster: L.MarkerCluster) => {
    const markers = cluster.getAllChildMarkers();
    const clusterEntities: ClusterEntity[] = markers
      .map((marker: any) => marker.options.entity)
      .filter(Boolean)
      .slice(0, 25);

    if (clusterEntities.length === 0) return;

    const popupContent = document.createElement('div');
    popupContent.className = 'cluster-popup-wrapper';
    
    const popupHtml = ReactDOMServer.renderToString(
      <ClusterPopup 
        entities={clusterEntities}
        onSelectEntity={() => {}}
      />
    );
    
    popupContent.innerHTML = popupHtml;

    setTimeout(() => {
      const items = popupContent.querySelectorAll('.cluster-popup-item');
      items.forEach((item, index) => {
        item.addEventListener('click', () => {
          const entity = clusterEntities[index];
          
          // Navigation vers les pages selon le type d'entité
          if (entity.type === 'airport') {
            navigate(`/airport/${entity.ident}`);
          } else if (entity.type === 'navaid') {
            navigate(`/navaid/${entity.id}`);
          } else if (entity.type === 'waypoint') {
            navigate(`/waypoint/${entity.id}`);
          }
          
          if (mapRef.current) {
            mapRef.current.closePopup();
          }
        });
      });
    }, 0);

    const popup = L.popup({
      maxWidth: 400,
      maxHeight: 500,
      className: 'cluster-list-popup'
    })
      .setLatLng(cluster.getLatLng())
      .setContent(popupContent);

    if (mapRef.current) {
      popup.openOn(mapRef.current);
    }
  }, [navigate]);

  // Convertir les entités en ClusterEntity pour le clustering unifié
  // const allClusterEntities = useMemo(() => {
  //   const entities: ClusterEntity[] = [];
    
  //   // Ajouter les aéroports
  //   filteredAirports.forEach(airport => {
  //     entities.push({
  //       id: airport.id,
  //       ident: airport.ident,
  //       name: airport.name,
  //       type: 'airport',
  //       lat: airport.lat,
  //       lon: airport.lon,
  //       country: airport.country,
  //       iataCode: airport.iataCode,
  //       icaoCode: airport.icaoCode,
  //       airportType: airport.type
  //     });
  //   });
    
  //   // Ajouter les navaids si affichés et zoom >= 6
  //   if (showNavaids && currentZoom >= 6) {
  //     navaids.forEach(navaid => {
  //       entities.push({
  //         id: navaid.id,
  //         ident: navaid.ident,
  //         name: navaid.name,
  //         type: 'navaid',
  //         lat: navaid.latitudeDeg,
  //         lon: navaid.longitudeDeg,
  //         country: navaid.isoCountry,
  //         navaidType: navaid.type,
  //         frequencyKhz: navaid.frequencyKhz
  //       });
  //     });
  //   }
    
  //   // Ajouter les waypoints si affichés et zoom >= 7
  //   if (showWaypoints && currentZoom >= 7) {
  //     waypoints.forEach(waypoint => {
  //       entities.push({
  //         id: waypoint.id,
  //         ident: waypoint.ident,
  //         name: waypoint.ident,
  //         type: 'waypoint',
  //         lat: waypoint.latitude,
  //         lon: waypoint.longitude,
  //         country: waypoint.countryCode,
  //         countryCode: waypoint.countryCode,
  //         countryName: waypoint.countryName
  //       });
  //     });
  //   }
    
  //   return entities;
  // }, [filteredAirports, navaids, waypoints, showNavaids, showWaypoints, currentZoom]);

  const displayStats = useMemo(() => {
    const percentage = count > 0 ? ((filteredAirports.length / count) * 100).toFixed(1) : '0';
    return {
      displayed: filteredAirports.length,
      total: count,
      percentage
    };
  }, [filteredAirports.length, count]);

  const airportTypes = [
    "large_airport",
    "medium_airport",
    "small_airport",
    "heliport",
    "seaplane_base",
    "closed_airport"
  ];

  function toggleType(type:string) {
    const current = filters.types || [];

    if (current.includes(type)) {
      setFilters({ types: current.filter(t => t !== type) });
    } else {
      setFilters({ types: [...current, type] });
    }
  }

  return (
    <div className="map-container">
      {/* Bannière d'affichage de route */}
      {routeLineData && (
        <div className="route-info-banner">
          <span>
            ✈️ Route: <strong>{routeLineData.source.code}</strong> → <strong>{routeLineData.destination.code}</strong>
          </span>
          <button onClick={handleCloseRoute} className="close-route-btn">✕ Close</button>
        </div>
      )}

      {error && (
        <div className="error-banner">
          Error: {error}
        </div>
      )}

      {/* PANNEAU DE CONTRÔLES */}
      <div className="map-controls">
        <div className="controls-header">
          <h3>Filters & Controls</h3>
          <button 
            className="btn-refresh" 
            onClick={handleRefresh}
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <div className="control-group">
          <label htmlFor="country-filter">Country (ISO Code)</label>
          <input
            id="country-filter"
            type="text"
            value={filters.country || ''}
            onChange={(e) => setFilters({ country: e.target.value.toUpperCase() || null })}
            placeholder="FR, US, GB..."
            maxLength={2}
          />
        </div>

        <div className="control-group">
          <label htmlFor="type-filter">Airport Type</label>
          <div id='type-filter'>
            {airportTypes.map(type => (
              <label key={type}>
                <input
                  type="checkbox"
                  checked={filters.types?.includes(type) || false}
                  onChange={() => toggleType(type)}
                />
                {type}
              </label>
            ))}
          </div>
        </div>

        {/* Contrôles pour les navaids et waypoints */}
        <div className="control-group">
          <label>Navigation Aids</label>
          <div className="control-group checkbox">
            <label>
              <input
                type="checkbox"
                checked={showNavaids}
                onChange={(e) => setShowNavaids(e.target.checked)}
              />
              Show Navaids (zoom ≥ 6)
              {loadingNavaids && <span className="loading-indicator"> ⏳</span>}
              {showNavaids && navaids.length > 0 && <span className="count-badge"> ({navaids.length})</span>}
            </label>
          </div>
          <div className="control-group checkbox">
            <label>
              <input
                type="checkbox"
                checked={showWaypoints}
                onChange={(e) => setShowWaypoints(e.target.checked)}
              />
              Show Waypoints (zoom ≥ 7)
              {loadingWaypoints && <span className="loading-indicator"> ⏳</span>}
              {showWaypoints && waypoints.length > 0 && <span className="count-badge"> ({waypoints.length})</span>}
            </label>
          </div>
        </div>
      </div>

      {/* CARTE LEAFLET */}
      <MapContainer
        center={MAP_CONFIG.DEFAULT_CENTER}
        zoom={MAP_CONFIG.DEFAULT_ZOOM}
        minZoom={MAP_CONFIG.MIN_ZOOM}
        maxZoom={MAP_CONFIG.MAX_ZOOM}
        className="leaflet-map"
        ref={mapRef}
        whenReady={() => {
          console.log('Map ready!');
        }}
      >
        <TileLayer
          url={TILES_URL}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <MapEventHandler 
          onBoundsChange={handleBoundsChange}
          onZoomChange={handleZoomChange}
        />

        <MapCenter center={focusCenter} zoom={12} />

        {routeLineData && (
          <RouteLine routeData={routeLineData} />
        )}

        <MarkerClusterGroup
          chunkedLoading
          showCoverageOnHover={false}
          spiderfyOnMaxZoom={false}
          disableClusteringAtZoom={15}
          maxClusterRadius={50}
          iconCreateFunction={createClusterCustomIcon}
          onClick={(cluster: any) => handleClusterClick(cluster.layer)}
        >
          {filteredAirports.map((airport) => (
            <AirportMarker
              key={`airport-${airport.id}`}
              airport={{...airport} as any}
              onViewDetails={handleViewDetails}
              entity={{
                id: airport.id,
                ident: airport.ident,
                name: airport.name,
                type: 'airport',
                lat: airport.lat,
                lon: airport.lon,
                country: airport.country,
                iataCode: airport.iataCode,
                icaoCode: airport.icaoCode,
                airportType: airport.type
              }}
            />
          ))}
          
          {showNavaids && navaids.map((navaid) => (
            <NavaidMarker 
              key={`navaid-${navaid.id}`} 
              navaid={navaid}
              entity={{
                id: navaid.id,
                ident: navaid.ident,
                name: navaid.name,
                type: 'navaid',
                lat: navaid.latitudeDeg,
                lon: navaid.longitudeDeg,
                country: navaid.isoCountry,
                navaidType: navaid.type,
                frequencyKhz: navaid.frequencyKhz
              }}
            />
          ))}

          {showWaypoints && waypoints.map((waypoint) => (
            <WaypointMarker 
              key={`waypoint-${waypoint.id}`} 
              waypoint={waypoint}
              entity={{
                id: waypoint.id,
                ident: waypoint.ident,
                name: waypoint.ident,
                type: 'waypoint',
                lat: waypoint.latitude,
                lon: waypoint.longitude,
                country: waypoint.countryCode,
                countryCode: waypoint.countryCode,
                countryName: waypoint.countryName
              }}
            />
          ))}
        </MarkerClusterGroup>
      </MapContainer>

      <div style={{
        position: 'absolute',
        bottom: '1rem',
        left: '1rem',
        background: 'white',
        padding: '0.5rem 1rem',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        zIndex: 1000,
        fontSize: '0.875rem'
      }}>
        Zoom: {currentZoom} | Showing: {displayStats.displayed.toLocaleString()} / {displayStats.total.toLocaleString()} ({displayStats.percentage}%)
      </div>
    </div>
  );
};