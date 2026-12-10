import React, { useEffect, useCallback, useMemo, useState, useRef } from 'react';
import { MapContainer, TileLayer, useMapEvents, Polyline, useMap, Marker, Popup, ZoomControl } from 'react-leaflet';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import ReactDOMServer from 'react-dom/server';
import { useAirports } from '../hooks/useAirports';
import { AirportMarker } from '../components/Map/AirportMarker';
import { NavaidMarker } from '../components/Map/NavaidMarker';
import { WaypointMarker } from '../components/Map/WaypointMarker';
import { ClusterPopup } from '../components/Map/ClusterPopup';
import { FilterButton } from '../components/Map/FilterButton';
import { FilterPanel, type MapFilters } from '../components/Map/FilterPanel';
import { SearchBar } from '../components/Map/SearchBar';
import { MAP_CONFIG, TILES_URL, API_BASE_URL } from '../lib/constants';
import { fetchNavaids, fetchWaypoints } from '../lib/api';
import type { MapBounds, Navaid, Waypoint, ClusterEntity, AirportLight } from '../types/airport';
import 'leaflet/dist/leaflet.css';
import '../styles/map.css';
import '../styles/cluster-popup.css';

// STATE MANAGEMENT
const MAP_STATE_KEY = 'aviation_map_state';

interface MapState {
  center: [number, number];
  zoom: number;
}

const saveMapState = (state: MapState) => {
  try {
    sessionStorage.setItem(MAP_STATE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Error saving map state:', err);
  }
};

const loadMapState = (): MapState | null => {
  try {
    const saved = sessionStorage.getItem(MAP_STATE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (err) {
    return null;
  }
};

// GREAT CIRCLE CALCULATION
const calculateGreatCirclePoints = (
  lat1: number, lon1: number, lat2: number, lon2: number, numPoints: number = 100
): [number, number][] => {
  const toRadians = (deg: number) => (deg * Math.PI) / 180;
  const toDegrees = (rad: number) => (rad * 180) / Math.PI;

  const lat1Rad = toRadians(lat1);
  const lon1Rad = toRadians(lon1);
  const lat2Rad = toRadians(lat2);
  const lon2Rad = toRadians(lon2);

  const d = Math.acos(
    Math.sin(lat1Rad) * Math.sin(lat2Rad) + 
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.cos(lon2Rad - lon1Rad)
  );

  if (d < 0.0001) return [[lat1, lon1], [lat2, lon2]];

  const points: [number, number][] = [];
  for (let i = 0; i <= numPoints; i++) {
    const fraction = i / numPoints;
    const a = Math.sin((1 - fraction) * d) / Math.sin(d);
    const b = Math.sin(fraction * d) / Math.sin(d);
    const x = a * Math.cos(lat1Rad) * Math.cos(lon1Rad) + b * Math.cos(lat2Rad) * Math.cos(lon2Rad);
    const y = a * Math.cos(lat1Rad) * Math.sin(lon1Rad) + b * Math.cos(lat2Rad) * Math.sin(lon2Rad);
    const z = a * Math.sin(lat1Rad) + b * Math.sin(lat2Rad);
    points.push([toDegrees(Math.atan2(z, Math.sqrt(x * x + y * y))), toDegrees(Math.atan2(y, x))]);
  }
  return points;
};

interface RouteLineData {
  source: { lat: number; lon: number; code: string; name: string };
  destination: { lat: number; lon: number; code: string; name: string };
}

interface MapViewState {
  filters?: MapFilters;
  mapState?: {
    center: [number, number];
    zoom: number;
    bounds?: MapBounds;
  };
  focusCenter?: [number, number];
  focusedAirport?: AirportLight | null;
  routeLineData?: RouteLineData | null;
  showNavaids?: boolean;
  showWaypoints?: boolean;
  navaidTypes?: string[];
}

// MAP COMPONENTS
const MapEventHandler: React.FC<{
  onBoundsChange: (bounds: MapBounds) => void;
  onZoomChange: (zoom: number) => void;
  onMapMove: (center: [number, number], zoom: number) => void;
}> = ({ onBoundsChange, onZoomChange, onMapMove }) => {
  const map = useMapEvents({
    moveend: () => {
      const bounds = map.getBounds();
      const center = map.getCenter();
      onBoundsChange({
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest()
      });
      onMapMove([center.lat, center.lng], map.getZoom());
    },
    zoomend: () => onZoomChange(map.getZoom())
  });
  return null;
};

const MapCenter: React.FC<{ center: [number, number] | null; zoom?: number }> = ({ center, zoom }) => {
  const map = useMap();
  const prevRef = useRef<string>('');
  useEffect(() => {
    if (center) {
      const key = `${center[0]}-${center[1]}`;
      if (key !== prevRef.current) {
        map.setView(center, zoom || 12, { animate: true });
        prevRef.current = key;
      }
    }
  }, [center, zoom, map]);
  return null;
};

const RouteLine: React.FC<{ routeData: RouteLineData | null }> = ({ routeData }) => {
  const map = useMap();
  const arcPositions = useMemo(() => 
    routeData ? calculateGreatCirclePoints(
      routeData.source.lat, routeData.source.lon,
      routeData.destination.lat, routeData.destination.lon, 100
    ) : [], [routeData]);
  
  useEffect(() => {
    if (arcPositions.length > 0) {
      map.fitBounds(L.latLngBounds(arcPositions), { padding: [80, 80] });
    }
  }, [arcPositions, map]);
  
  if (!routeData) return null;
  
  return (
    <>
      <Polyline positions={arcPositions} pathOptions={{
        color: '#0ea5e9', weight: 4, opacity: 0.8, dashArray: '12, 8'
      }} />
      <RouteMarker position={[routeData.source.lat, routeData.source.lon]}
        code={routeData.source.code} name={routeData.source.name} type="source" />
      <RouteMarker position={[routeData.destination.lat, routeData.destination.lon]}
        code={routeData.destination.code} name={routeData.destination.name} type="destination" />
    </>
  );
};

const RouteMarker: React.FC<{
  position: [number, number]; code: string; name: string; type: 'source' | 'destination';
}> = ({ position, code, name, type }) => {
  const color = type === 'source' ? '#22c55e' : '#ef4444';
  const icon = L.divIcon({
    html: `<div style="background:${color};color:white;padding:6px 12px;border-radius:6px;font-weight:bold;font-size:13px;box-shadow:0 3px 6px rgba(0,0,0,0.3);border:2px solid white">${code}</div>`,
    iconSize: [50, 26], iconAnchor: [25, 13]
  });
  return (
    <Marker position={position} icon={icon}>
      <Popup><strong>{code}</strong><br/>{name}<br/><em>{type === 'source' ? ' Departure' : 'Arrival'}</em></Popup>
    </Marker>
  );
};

const FocusedAirportMarker: React.FC<{
  position: [number, number]; airport: AirportLight; onViewDetails: (ident: string) => void;
}> = ({ position, airport, onViewDetails }) => {
  const markerRef = useRef<L.Marker>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (markerRef.current) markerRef.current.openPopup();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const code = airport.iataCode || airport.icaoCode || airport.ident;
  const icon = L.divIcon({
    html: `<div style="background:linear-gradient(135deg,#3b82f6,#2563eb);color:white;padding:8px 14px;border-radius:8px;font-weight:bold;font-size:15px;box-shadow:0 4px 12px rgba(59,130,246,0.5);border:3px solid white;animation:pulse 2s ease-in-out infinite">✈ ${code}</div><style>@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}</style>`,
    iconSize: [70, 34], iconAnchor: [35, 17]
  });

  return (
    <Marker ref={markerRef} position={position} icon={icon}>
      <Popup closeButton={true}>
        <div style={{ minWidth: '220px', padding: '4px' }}>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#1e40af', marginBottom: '6px' }}>{code}</div>
          <div style={{ fontSize: '14px', color: '#374151', marginBottom: '10px' }}>{airport.name}</div>
          <button onClick={() => onViewDetails(airport.ident)} 
            style={{ width: '100%', padding: '8px 16px', background: 'linear-gradient(135deg,#DDDEE0FF,#2563eb)', 
                     color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}>
             View Details
          </button>
        </div>
      </Popup>
    </Marker>
  );
};

// MAIN COMPONENT
export const MapView: React.FC = () => {
  const mapRef = useRef<L.Map | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const locationState = useMemo(() => {
    return (location.state || {}) as MapViewState;
  }, [location.state]);

  // UI State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [focusCenter, setFocusCenter] = useState<[number, number] | null>(
    locationState.focusCenter || null
  );
  const [focusedAirport, setFocusedAirport] = useState<AirportLight | null>(
    locationState.focusedAirport || null
  );
  const [routeLineData, setRouteLineData] = useState<RouteLineData | null>(
    locationState.routeLineData || null
  );

  // Navaids & Waypoints
  const [navaids, setNavaids] = useState<Navaid[]>([]);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [showNavaids, setShowNavaids] = useState<boolean>(locationState.showNavaids ?? true);
  const [showWaypoints, setShowWaypoints] = useState<boolean>(locationState.showWaypoints ?? true);
  const [navaidTypes, setNavaidTypes] = useState<string[]>(locationState.navaidTypes || []);
  const [loadingNavaids, setLoadingNavaids] = useState<boolean>(false);
  const [loadingWaypoints, setLoadingWaypoints] = useState<boolean>(false);

  // Map State
  const savedState = useRef(loadMapState());
  const initialCenter = locationState.mapState?.center || savedState.current?.center || MAP_CONFIG.DEFAULT_CENTER;
  const initialZoom = locationState.mapState?.zoom || savedState.current?.zoom || MAP_CONFIG.DEFAULT_ZOOM;
  const initialBounds = locationState.mapState?.bounds || null;

  const { airports, loading, error, filters, setFilters, loadAirportsDebounced, count } = useAirports({
    initialFilters: { 
      types: locationState.filters?.types ?? null, 
      country: locationState.filters?.country ?? null,
      continent: locationState.filters?.continent ?? null,
      regions: locationState.filters?.regions ?? null
    },
    autoLoad: false
  });

  const [currentZoom, setCurrentZoom] = useState<number>(initialZoom);
  const [currentBounds, setCurrentBounds] = useState<MapBounds | null>(initialBounds);
  const [mapCenter, setMapCenter] = useState<[number, number]>(initialCenter);
  const isInitialLoad = useRef(true);
  const [displayLimit, setDisplayLimit] = useState<number>(1000);

  // Calculate active filter count
  const activeFilterCount = useMemo(() => {
    return (
      (filters.types?.length || 0) +
      (filters.country ? 1 : 0) +
      (filters.continent ? 1 : 0) +
      (filters.regions?.length || 0) +
      (!showNavaids ? 1 : 0) +
      (!showWaypoints ? 1 : 0) +
      navaidTypes.length
    );
  }, [filters, showNavaids, showWaypoints, navaidTypes]);

  const navigateWithState = useCallback((path: string) => {
    const stateToSave: MapViewState = {
      filters,
      mapState: {
        center: mapCenter,
        zoom: currentZoom,
        bounds: currentBounds || undefined
      },
      focusCenter: focusCenter || undefined,
      focusedAirport: focusedAirport || undefined,
      routeLineData: routeLineData || undefined,
      showNavaids,
      showWaypoints,
      navaidTypes
    };
    
    navigate(path, { state: stateToSave });
  }, [filters, mapCenter, currentZoom, currentBounds, focusCenter, focusedAirport, routeLineData, showNavaids, showWaypoints, navaidTypes, navigate]);

  const handleViewDetails = useCallback((ident: string) => {
    navigateWithState(`/airport/${ident}`);
  }, [navigateWithState]);

  const handleAirportSelect = useCallback((airport: any) => {
    if (airport.latitudeDeg && airport.longitudeDeg) {
      const airportLight: AirportLight = {
        id: airport.id,
        ident: airport.ident,
        iataCode: airport.iataCode,
        icaoCode: airport.icaoCode,
        name: airport.name,
        type: airport.type,
        lat: airport.latitudeDeg,
        lon: airport.longitudeDeg,
        country: airport.isoCountry
      };
      setFocusCenter([airport.latitudeDeg, airport.longitudeDeg]);
      setFocusedAirport(airportLight);
    }
  }, []);

  useEffect(() => {
    const airportCode = searchParams.get('airport');
    const routeParam = searchParams.get('route');
    
    if (airportCode) fetchAirportByCode(airportCode);
    if (routeParam) {
      const [source, destination] = routeParam.split('-');
      if (source && destination) fetchRouteAirports(source, destination);
    }
  }, [searchParams]);

  const fetchAirportByCode = async (code: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/airports/${code}`);
      if (response.ok) {
        const data = await response.json();
        const airport = data.airport;
        handleAirportSelect(airport);
        searchParams.delete('airport');
        searchParams.delete('focus');
        setSearchParams(searchParams, { replace: true });
      }
    } catch (err) {
      console.error('Error fetching airport:', err);
    }
  };

  const fetchRouteAirports = async (sourceCode: string, destCode: string) => {
    try {
      const [sourceRes, destRes] = await Promise.all([
        fetch(`${API_BASE_URL}/airports/${sourceCode}`),
        fetch(`${API_BASE_URL}/airports/${destCode}`)
      ]);
      if (sourceRes.ok && destRes.ok) {
        const [sourceData, destData] = await Promise.all([sourceRes.json(), destRes.json()]);
        const source = sourceData.airport;
        const dest = destData.airport;
        if (source?.latitudeDeg && dest?.latitudeDeg) {
          setRouteLineData({
            source: { lat: source.latitudeDeg, lon: source.longitudeDeg, 
                     code: source.iataCode || source.icaoCode || sourceCode, name: source.name },
            destination: { lat: dest.latitudeDeg, lon: dest.longitudeDeg,
                          code: dest.iataCode || dest.icaoCode || destCode, name: dest.name }
          });
          searchParams.delete('route');
          searchParams.delete('showLine');
          setSearchParams(searchParams, { replace: true });
        }
      }
    } catch (err) {
      console.error('Error fetching route airports:', err);
    }
  };

  const handleMapMove = useCallback((center: [number, number], zoom: number) => {
    setMapCenter(center);
    saveMapState({ center, zoom });
  }, []);

  // CORRECTION dans loadNavaids et loadWaypoints

const loadNavaids = useCallback(async (bounds: MapBounds) => {
  if (currentZoom < 6 || !showNavaids) { 
    setNavaids([]); 
    return; 
  }
  
  setLoadingNavaids(true);
  try {
    const params: any = {
      minLat: bounds.south,
      maxLat: bounds.north,
      minLon: bounds.west,
      maxLon: bounds.east,
      limit: 300
    };
    
    // CORRECTION 1: Ajouter le filtre country
    if (filters.country) {
      params.country = filters.country;
    }
    
    // CORRECTION 2: Passer les types correctement
    if (navaidTypes.length > 0) {
      params.types = navaidTypes; // Pas 'type' mais 'types'
    }
    
    console.log('Loading navaids with params:', params);
    
    const data = await fetchNavaids(params);
    setNavaids(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error('Error loading navaids:', err);
    setNavaids([]);
  } finally {
    setLoadingNavaids(false);
  }
}, [currentZoom, showNavaids, navaidTypes, filters.country]); // AJOUTER filters.country dans les dépendances

const loadWaypoints = useCallback(async (bounds: MapBounds) => {
  if (currentZoom < 7 || !showWaypoints) { 
    setWaypoints([]); 
    return; 
  }
  
  setLoadingWaypoints(true);
  try {
    const params: any = {
      minLat: bounds.south,
      maxLat: bounds.north,
      minLon: bounds.west,
      maxLon: bounds.east,
      limit: 300
    };
    
    // CORRECTION: Ajouter le filtre country
    if (filters.country) {
      params.country = filters.country;
    }
    
    console.log(' Loading waypoints with params:', params);
    
    const data = await fetchWaypoints(params);
    setWaypoints(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error('Error loading waypoints:', err);
    setWaypoints([]);
  } finally {
    setLoadingWaypoints(false);
  }
}, [currentZoom, showWaypoints, filters.country]); // AJOUTER filters.country dans les dépendances



  useEffect(() => {
    if (currentBounds) {
      loadNavaids(currentBounds);
      loadWaypoints(currentBounds);
    }
  }, [currentBounds, currentZoom, showNavaids, showWaypoints, navaidTypes, loadNavaids, loadWaypoints]);

  useEffect(() => {
    if (isInitialLoad.current && currentBounds) {
      loadAirportsDebounced(currentBounds, 0);
      isInitialLoad.current = false;
    }
  }, [currentBounds, loadAirportsDebounced]);

  useEffect(() => {
    if (locationState.mapState && mapRef.current) {
      const timer = setTimeout(() => {
        mapRef.current?.setView(
          locationState.mapState!.center,
          locationState.mapState!.zoom,
          { animate: true, duration: 0.5 }
        );
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [locationState.mapState]);

  const getDisplayLimit = useCallback((zoom: number): number => {
    if (zoom < 3) return 500;
    if (zoom < 5) return 1500;
    if (zoom < 7) return 3000;
    if (zoom < 9) return 5000;
    return 10000;
  }, []);

  const filteredAirports = useMemo(() => {
    let filtered = airports;
    
    if (filters.types && filters.types.length > 0) {
      filtered = filtered.filter(a => filters.types!.includes(a.type));
      
      if (currentZoom < 4) {
        filtered = filtered.filter(a => a.type === 'large_airport');
      } else if (currentZoom < 6) {
        filtered = filtered.filter(a => a.type === 'large_airport' || a.type === 'medium_airport');
      } else if (currentZoom < 8) {
        filtered = filtered.filter(a => ['large_airport', 'medium_airport', 'small_airport'].includes(a.type));
      }
    } else {
      if (currentZoom < 4) {
        filtered = filtered.filter(a => a.type === 'large_airport');
      } else if (currentZoom < 6) {
        filtered = filtered.filter(a => a.type === 'large_airport' || a.type === 'medium_airport');
      } else if (currentZoom < 8) {
        filtered = filtered.filter(a => ['large_airport', 'medium_airport', 'small_airport'].includes(a.type));
      }
    }
    
    if (filters.country) {
      filtered = filtered.filter(a => a.country === filters.country);
    }
    
    if (filtered.length > displayLimit && currentBounds) {
      const centerLat = (currentBounds.north + currentBounds.south) / 2;
      const centerLon = (currentBounds.east + currentBounds.west) / 2;
      filtered = filtered.map(airport => ({ 
        airport, 
        distance: Math.sqrt(Math.pow(airport.lat - centerLat, 2) + Math.pow(airport.lon - centerLon, 2)) 
      }))
        .sort((a, b) => a.distance - b.distance)
        .slice(0, displayLimit)
        .map(item => item.airport);
    } else {
      filtered = filtered.slice(0, displayLimit);
    }
    
    return filtered;
  }, [airports, currentZoom, displayLimit, currentBounds, filters]);

  const handleBoundsChange = useCallback((bounds: MapBounds) => {
    setCurrentBounds(bounds);
    loadAirportsDebounced(bounds, 600);
  }, [loadAirportsDebounced]);

  const handleZoomChange = useCallback((zoom: number) => {
    setCurrentZoom(zoom);
    setDisplayLimit(getDisplayLimit(zoom));
  }, [getDisplayLimit]);

  useEffect(() => {
    if (!isInitialLoad.current && currentBounds) {
      loadAirportsDebounced(currentBounds, 200);
    }
  }, [filters, currentBounds, loadAirportsDebounced]);

  const createClusterCustomIcon = useCallback((cluster: L.MarkerCluster) => {
    const count = cluster.getChildCount();
    const className = count < 10 ? 'small' : count < 100 ? 'medium' : 'large';
    return L.divIcon({
      html: `<div><span>${count}</span></div>`,
      className: `marker-cluster marker-cluster-${className}`,
      iconSize: L.point(40, 40)
    });
  }, []);

  const handleClusterClick = useCallback((cluster: L.MarkerCluster) => {
    const markers = cluster.getAllChildMarkers();
    const clusterEntities: ClusterEntity[] = markers.map((marker: any) => marker.options.entity).filter(Boolean).slice(0, 25);
    if (clusterEntities.length === 0) return;
    
    const handleSelectEntity = (entity: ClusterEntity) => {
      let path = '';
      switch (entity.type) {
        case 'airport':
          path = `/airport/${entity.ident}`;
          break;
        case 'navaid':
          path = `/navaid/${entity.id}`;
          break;
        case 'waypoint':
          path = `/waypoint/${entity.id}`;
          break;
      }
      if (path) {
        navigateWithState(path);
      }
    };
    
    const popupContent = document.createElement('div');
    popupContent.className = 'cluster-popup-wrapper';
    popupContent.innerHTML = ReactDOMServer.renderToString(
      <ClusterPopup entities={clusterEntities} onSelectEntity={handleSelectEntity} />
    );
    
    setTimeout(() => {
      const items = popupContent.querySelectorAll('.cluster-popup-item');
      items.forEach((item, index) => {
        item.addEventListener('click', () => {
          const entity = clusterEntities[index];
          handleSelectEntity(entity);
        });
      });
    }, 0);
    
    const popup = L.popup({
      maxWidth: 400,
      maxHeight: 500,
      className: 'cluster-list-popup',
      autoClose: false,
      closeOnClick: false
    }).setLatLng(cluster.getLatLng()).setContent(popupContent);
    
    if (mapRef.current) popup.openOn(mapRef.current);
  }, [navigateWithState]);

  return (
    <div className="map-container">
      {/* Top Bar */}
      <div className="map-top-bar">
        <SearchBar onAirportSelect={handleAirportSelect} />
        <FilterButton 
          onClick={() => setIsFilterOpen(true)} 
          filterCount={activeFilterCount} 
        />
      </div>

      {/* Filter Panel */}
      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        onFiltersChange={setFilters}
        showNavaids={showNavaids}
        showWaypoints={showWaypoints}
        onShowNavaidsChange={setShowNavaids}
        onShowWaypointsChange={setShowWaypoints}
        navaidTypes={navaidTypes}
        onNavaidTypesChange={setNavaidTypes}
      />

      {/* Route Banner */}
      {routeLineData && (
        <div className="route-info-banner">
          <span>Route: <strong>{routeLineData.source.code}</strong> → <strong>{routeLineData.destination.code}</strong></span>
          <button onClick={() => setRouteLineData(null)} className="close-route-btn">✕ Close</button>
        </div>
      )}

      {/* Error Banner */}
      {error && <div className="error-banner">Error: {error}</div>}

      {/* Map */}
      <MapContainer 
        center={mapCenter} 
        zoom={currentZoom} 
        minZoom={MAP_CONFIG.MIN_ZOOM}
        maxZoom={MAP_CONFIG.MAX_ZOOM} 
        className="leaflet-map"
        zoomControl={false}
        ref={mapRef}
        whenReady={() => {
          if (locationState.mapState && mapRef.current) {
            setTimeout(() => {
              mapRef.current?.setView(
                locationState.mapState!.center,
                locationState.mapState!.zoom,
                { animate: false }
              );
            }, 50);
          }
        }}
      >
        <ZoomControl position="topleft" />
        <TileLayer
          url={TILES_URL} 
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' 
        />
        <MapEventHandler 
          onBoundsChange={handleBoundsChange} 
          onZoomChange={handleZoomChange} 
          onMapMove={handleMapMove} 
        />
        <MapCenter center={focusCenter} zoom={12} />
        {routeLineData && <RouteLine routeData={routeLineData} />}
        {focusedAirport && focusCenter && (
          <FocusedAirportMarker 
            position={focusCenter} 
            airport={focusedAirport} 
            onViewDetails={handleViewDetails} 
          />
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
    </div>
  );
};