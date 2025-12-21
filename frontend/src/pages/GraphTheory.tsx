// src/pages/ShortestPathFinder.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, ArrowRight, Plane, Loader2, ArrowLeft } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/shortest-path.css';

const API_BASE = 'http://localhost:7070/api';
const STORAGE_KEY = 'shortest_path_search_history';

interface Airport {
  id: number;
  ident: string;
  name: string;
  iataCode: string;
  icaoCode: string;
  municipality: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface PathNode {
  airport: {
    id: number;
    ident: string;
    name: string;
    iataCode: string;
    municipality: string;
    country: string;
    latitude: number;
    longitude: number;
  };
  distance: number;
}

interface PathResponse {
  path: PathNode[];
  totalDistance: number;
  stops: number;
}

interface SearchHistory {
  origin: Airport;
  destination: Airport;
  pathData: PathResponse;
  timestamp: number;
}

export function GraphTheory() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [originQuery, setOriginQuery] = useState('');
  const [destinationQuery, setDestinationQuery] = useState('');
  const [originResults, setOriginResults] = useState<Airport[]>([]);
  const [destinationResults, setDestinationResults] = useState<Airport[]>([]);
  const [selectedOrigin, setSelectedOrigin] = useState<Airport | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Airport | null>(null);
  const [pathData, setPathData] = useState<PathResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showOriginDropdown, setShowOriginDropdown] = useState(false);
  const [showDestinationDropdown, setShowDestinationDropdown] = useState(false);
  const [returningFromNavigation, setReturningFromNavigation] = useState(false);
  
  const originRef = useRef<HTMLDivElement>(null);
  const destinationRef = useRef<HTMLDivElement>(null);

  // Sauvegarder l'état avant la navigation
  const saveCurrentState = () => {
    if (selectedOrigin && selectedDestination && pathData) {
      const history: SearchHistory = {
        origin: selectedOrigin,
        destination: selectedDestination,
        pathData: pathData,
        timestamp: Date.now()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    }
  };

  // Restaurer l'état au retour
  useEffect(() => {
    const savedHistory = localStorage.getItem(STORAGE_KEY);
    if (savedHistory) {
      try {
        const history: SearchHistory = JSON.parse(savedHistory);
        // Vérifier que ce n'est pas trop vieux (24h max)
        if (Date.now() - history.timestamp < 24 * 60 * 60 * 1000) {
          setSelectedOrigin(history.origin);
          setSelectedDestination(history.destination);
          setOriginQuery(`${history.origin.iataCode || history.origin.icaoCode} - ${history.origin.name}`);
          setDestinationQuery(`${history.destination.iataCode || history.destination.icaoCode} - ${history.destination.name}`);
          setPathData(history.pathData);
          setReturningFromNavigation(true);
        }
      } catch (err) {
        console.error('Error restoring history:', err);
      }
    }
  }, []);

  useEffect(() => {
    if (originQuery.length >= 2 && !returningFromNavigation) {
      searchAirports(originQuery, 'origin');
    } else {
      setOriginResults([]);
    }
  }, [originQuery, returningFromNavigation]);

  useEffect(() => {
    if (destinationQuery.length >= 2 && !returningFromNavigation) {
      searchAirports(destinationQuery, 'destination');
    } else {
      setDestinationResults([]);
    }
  }, [destinationQuery, returningFromNavigation]);

  useEffect(() => {
    if (returningFromNavigation) {
      setReturningFromNavigation(false);
    }
  }, [returningFromNavigation]);

  const searchAirports = async (query: string, type: 'origin' | 'destination') => {
    try {
      const response = await fetch(`${API_BASE}/airports/search?q=${encodeURIComponent(query)}&limit=10`);
      const data = await response.json();
      if (type === 'origin') {
        setOriginResults(data.results || []);
        setShowOriginDropdown(true);
      } else {
        setDestinationResults(data.results || []);
        setShowDestinationDropdown(true);
      }
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const selectOrigin = (airport: Airport) => {
    setSelectedOrigin(airport);
    setOriginQuery(`${airport.iataCode || airport.icaoCode} - ${airport.name}`);
    setShowOriginDropdown(false);
    setOriginResults([]);
  };

  const selectDestination = (airport: Airport) => {
    setSelectedDestination(airport);
    setDestinationQuery(`${airport.iataCode || airport.icaoCode} - ${airport.name}`);
    setShowDestinationDropdown(false);
    setDestinationResults([]);
  };

  const findShortestPath = async () => {
    if (!selectedOrigin || !selectedDestination) {
      setError('Please select both origin and destination airports');
      return;
    }

    setLoading(true);
    setError(null);
    setPathData(null);

    try {
      const response = await fetch(
        `${API_BASE}/routes/shortest-path?from=${selectedOrigin.ident}&to=${selectedDestination.ident}`
      );
      
      if (!response.ok) {
        throw new Error('No route found between these airports');
      }

      const data = await response.json();
      setPathData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find route');
    } finally {
      setLoading(false);
    }
  };

  const navigateToAirport = (ident: string) => {
    saveCurrentState();
    navigate(`/airport/${ident}`);
  };

  const navigateToRoute = (source: string, destination: string) => {
    saveCurrentState();
    navigate(`/route/${source}/${destination}`);
  };

  const getNodeType = (index: number, totalLength: number): 'origin' | 'destination' | 'stopover' => {
    if (index === 0) return 'origin';
    if (index === totalLength - 1) return 'destination';
    return 'stopover';
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (originRef.current && !originRef.current.contains(event.target as Node)) {
        setShowOriginDropdown(false);
      }
      if (destinationRef.current && !destinationRef.current.contains(event.target as Node)) {
        setShowDestinationDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="shortest-path-container">
      <div className="shortest-path-content">
        <div className="shortest-path-header">
          <button 
            className="btn-back"
            onClick={() => navigate(-1)}
            style={{
              background: 'rgba(10, 61, 98, 0.1)',
              border: 'none',
              color: 'var(--aviation-navy)',
              padding: 'var(--spacing-sm) var(--spacing-md)',
              borderRadius: 'var(--border-radius-md)',
              fontSize: '13px',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
              marginBottom: 'var(--spacing-md)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--spacing-sm)',
              fontWeight: '600'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(10, 61, 98, 0.15)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(10, 61, 98, 0.1)'}
          >
            <ArrowLeft size={16} />
            BACK
          </button>
          <h1>SHORTEST PATH FINDER</h1>
          <p>Find the shortest route between two airports</p>
        </div>

        <div className="search-form">
          <div className="search-grid">
            <div ref={originRef} className="search-field">
              <label>Origin Airport</label>
              <div className="search-input-wrapper">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  value={originQuery}
                  onChange={(e) => setOriginQuery(e.target.value)}
                  placeholder="Search by code or name..."
                  className="search-input"
                />
              </div>
              
              {showOriginDropdown && originResults.length > 0 && (
                <div className="search-dropdown">
                  {originResults.map((airport) => (
                    <div
                      key={airport.id}
                      onClick={() => selectOrigin(airport)}
                      className="search-result-item"
                    >
                      <div className="search-result-name">
                        {airport.iataCode || airport.icaoCode} - {airport.name}
                      </div>
                      <div className="search-result-location">
                        {airport.municipality}, {airport.country}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="search-arrow">
              <ArrowRight size={24} color="var(--aviation-sky)" />
            </div>

            <div ref={destinationRef} className="search-field">
              <label>Destination Airport</label>
              <div className="search-input-wrapper">
                <MapPin size={16} className="search-icon" />
                <input
                  type="text"
                  value={destinationQuery}
                  onChange={(e) => setDestinationQuery(e.target.value)}
                  placeholder="Search by code or name..."
                  className="search-input"
                />
              </div>
              
              {showDestinationDropdown && destinationResults.length > 0 && (
                <div className="search-dropdown">
                  {destinationResults.map((airport) => (
                    <div
                      key={airport.id}
                      onClick={() => selectDestination(airport)}
                      className="search-result-item"
                    >
                      <div className="search-result-name">
                        {airport.iataCode || airport.icaoCode} - {airport.name}
                      </div>
                      <div className="search-result-location">
                        {airport.municipality}, {airport.country}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            className="btn-primary"
            onClick={findShortestPath}
            disabled={!selectedOrigin || !selectedDestination || loading}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spinner" />
                CALCULATING ROUTE
              </>
            ) : (
              <>
                <Plane size={16} />
                FIND SHORTEST PATH
              </>
            )}
          </button>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
        </div>

        {pathData && (
          <div className="results-grid">
            <div className="route-visualization">
              <h2>Route Visualization</h2>
              
              <div className="visual-path-container">
                {pathData.path.map((node, index) => (
                  <React.Fragment key={index}>
                    <div className="visual-airport-node">
                      <div
                        className={`airport-card ${getNodeType(index, pathData.path.length)}`}
                        onClick={() => navigateToAirport(node.airport.ident)}
                      >
                        <div className="airport-card-header">
                          <div className="airport-position-badge">
                            {index + 1}
                          </div>
                          <div className="airport-code">
                            {node.airport.iataCode}
                          </div>
                        </div>
                        <div className="airport-name">
                          {node.airport.name}
                        </div>
                        <div className="airport-location">
                          {node.airport.municipality}, {node.airport.country}
                        </div>
                      </div>
                    </div>

                    {index < pathData.path.length - 1 && (
                      <div className="route-arrow-connector">
                        <div className="arrow-line"></div>
                        <div className="arrow-head"></div>
                        
                        <div 
                          className="route-info-badge"
                          onClick={() => navigateToRoute(
                            node.airport.ident, 
                            pathData.path[index + 1].airport.ident
                          )}
                        >
                          <div className="route-info-text">Route Details</div>
                          <div className="route-info-distance">
                            {pathData.path[index + 1].distance.toFixed(0)} km
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="sidebar">
              <div className="stats-card">
                <h2>Route Statistics</h2>
                <div className="stats-grid">
                  <div className="stat-item">
                    <div className="stat-label">Total Distance</div>
                    <div className="stat-value">
                      {pathData.totalDistance.toFixed(0)} km
                    </div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Stops</div>
                    <div className="stat-value">{pathData.stops}</div>
                  </div>
                </div>
              </div>

              <div className="path-summary">
                <h2>Flight Path Summary</h2>
                <div className="path-summary-list">
                  {pathData.path.map((node, index) => (
                    <div
                      key={index}
                      className="path-summary-item"
                      onClick={() => navigateToAirport(node.airport.ident)}
                    >
                      <div className={`summary-badge ${getNodeType(index, pathData.path.length)}`}>
                        {index + 1}
                      </div>
                      <div className="summary-info">
                        <div className="summary-code">
                          {node.airport.iataCode}
                        </div>
                        <div className="summary-name">
                          {node.airport.name}
                        </div>
                      </div>
                      {index > 0 && (
                        <div className="summary-distance">
                          +{node.distance.toFixed(0)} km
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}