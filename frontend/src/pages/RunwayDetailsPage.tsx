import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { fetchRunwayDetails } from '../lib/api';
import type { RunwayDetailsResponse } from '../types/airport';
import '../styles/runway-details.css';
import { FiMap, FiMapPin, FiGlobe } from 'react-icons/fi';
import { FaCompass, FaMountain } from 'react-icons/fa';

const RunwayDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [data, setData] = useState<RunwayDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      if (!id) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const runwayData = await fetchRunwayDetails(parseInt(id));
        console.log(runwayData);
        setData(runwayData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load runway details');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  // Convertir pieds en mètres
  const feetToMeters = (feet: number | null): string => {
    if (feet === null) return 'N/A';
    return `${Math.round(feet * 0.3048)} m`;
  };

  // Formater la direction du cap
  const formatHeading = (heading: number | null): string => {
    if (heading === null) return 'N/A';
    return `${heading.toFixed(1)}°`;
  };

  // Formater la surface
  const formatSurface = (surface: string | null): string => {
    if (!surface) return 'Unknown';
    const surfaces: Record<string, string> = {
      'ASP': 'Asphalt',
      'CON': 'Concrete',
      'GRS': 'Grass',
      'GRE': 'Gravel',
      'TURF': 'Turf',
      'WATER': 'Water',
      'SAND': 'Sand',
      'DIRT': 'Dirt',
      'ICE': 'Ice',
      'SNOW': 'Snow',
    };
    return surfaces[surface.toUpperCase()] || surface;
  };

  // Générer l'URL Google Earth pour la piste
  const getGoogleEarthUrl = (lat: number | null, lon: number | null, heading?: number | null): string | undefined => {
    if (lat == null || lon == null) return undefined;
    
    // Si on a un heading, on l'utilise pour orienter la vue
    // Sinon on utilise une vue par défaut à 1000m d'altitude
    const altitude = 1000;
    const range = 2000;
    const tilt = 45; // Inclinaison pour voir la piste en 3D
    const h = heading ?? 0;
    
    return `https://earth.google.com/web/@${lat},${lon},${altitude}a,${range}d,35y,${h}h,${tilt}t,0r`;
  };

  if (loading) {
    return (
      <div className="runway-details-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading runway details...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="runway-details-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error || 'Runway not found'}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const { runway, airport } = data;

  // Calculer le point central de la piste pour Google Earth
  const runwayCenterLat = runway.leLatitudeDeg && runway.heLatitudeDeg 
    ? (runway.leLatitudeDeg + runway.heLatitudeDeg) / 2 
    : runway.leLatitudeDeg || runway.heLatitudeDeg;
  
  const runwayCenterLon = runway.leLongitudeDeg && runway.heLongitudeDeg 
    ? (runway.leLongitudeDeg + runway.heLongitudeDeg) / 2 
    : runway.leLongitudeDeg || runway.heLongitudeDeg;

  const googleEarthUrl = getGoogleEarthUrl(
    runwayCenterLat, 
    runwayCenterLon, 
    runway.leHeadingDegt
  );

  return (
    <div className="runway-details-page">
      {/* Header */}
      <div className="runway-header">
        <button className="btn-back" onClick={() => navigate(-1)}>
          ← Back
        </button>
        
        <div className="runway-hero">
          <div className="runway-icon-large">
            
          </div>
          <div className="runway-info">
            <h1>Runway {runway.leIdent}/{runway.heIdent}</h1>
            <div className="runway-airport">
              <Link to={`/?airport=${airport.ident}&focus=true`} className="airport-link">
                {airport.name}
              </Link>
              <span className="airport-codes">
                {airport.iataCode && <span className="code">{airport.iataCode}</span>}
                {airport.icaoCode && <span className="code">{airport.icaoCode}</span>}
              </span>
            </div>
           
            {airport.municipality && (
              <div className="runway-location">
                {airport.municipality}, {airport.country}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Badges */}
      <div className="runway-status">
        <span className={`status-badge ${runway.closed ? 'closed' : 'open'}`}>
          {runway.closed ? ' Closed' : ' Open'}
        </span>
        <span className={`status-badge ${runway.lighted ? 'lighted' : 'not-lighted'}`}>
          {runway.lighted ? '💡 Lighted' : '🌙 Not Lighted'}
        </span>
        {runway.surface && (
          <span className="status-badge surface">
            🛤️ {formatSurface(runway.surface)}
          </span>
        )}
      </div>

      {/* Dimensions */}
      <div className="runway-dimensions">
        <div className="dimension-card">
          <div className="dimension-icon"></div>
          <div className="dimension-info">
            <span className="dimension-label">Length</span>
            <span className="dimension-value">
              {runway.lengthFt ? `${runway.lengthFt.toLocaleString()} ft` : 'N/A'}
            </span>
            <span className="dimension-converted">
              {feetToMeters(runway.lengthFt)}
            </span>
          </div>
        </div>
        <div className="dimension-card">
          <div className="dimension-icon"></div>
          <div className="dimension-info">
            <span className="dimension-label">Width</span>
            <span className="dimension-value">
              {runway.widthFt ? `${runway.widthFt.toLocaleString()} ft` : 'N/A'}
            </span>
            <span className="dimension-converted">
              {feetToMeters(runway.widthFt)}
            </span>
          </div>
        </div>
      </div>

      {/* Threshold Details */}
      <div className="thresholds-section">
        <h2>Runway Thresholds</h2>
        
        <div className="thresholds-grid">
          {/* Low End Threshold */}
          <div className="threshold-card le">
            <div className="threshold-header">
              <span className="threshold-ident">{runway.leIdent || 'LE'}</span>
              <span className="threshold-label">Low End</span>
            </div>
            <div className="threshold-details">
              {runway.leHeadingDegt && (
                <div className="detail-row">
                  <span className="detail-label"><FaCompass/> Heading</span>
                  <span className="detail-value">{formatHeading(runway.leHeadingDegt)}</span>
                </div>
              )}
              {runway.leElevationFt && (
                <div className="detail-row">
                  <span className="detail-label"><FaMountain/> Elevation</span>
                  <span className="detail-value">{runway.leElevationFt.toLocaleString()} ft</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-label"><FiMapPin/> Latitude</span>
                <span className="detail-value">{runway.leLatitudeDeg?.toFixed(6) || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Longitude</span>
                <span className="detail-value">
                  {runway.leLongitudeDeg?.toFixed(6) || 'N/A'}
                </span>
              </div>
              {runway.leDisplacedThresholdFt && (
                <div className="detail-row displaced">
                  <span className="detail-label"> Displaced Threshold</span>
                  <span className="detail-value">{runway.leDisplacedThresholdFt} ft</span>
                </div>
              )}
              {runway.leLatitudeDeg && runway.leLongitudeDeg && (
                <div className="detail-row">
                  <a 
                    href={getGoogleEarthUrl(runway.leLatitudeDeg, runway.leLongitudeDeg, runway.leHeadingDegt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="google-earth-link-small"
                  >
                    <FiGlobe /> View LE on Google Earth
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Runway Visual */}
          <div className="runway-visual">
            <div className="runway-stripe"></div>
            <div className="runway-direction">
              <span className="direction-arrow">⟵</span>
              <span className="direction-text">
                {runway.leIdent} ↔ {runway.heIdent}
              </span>
              <span className="direction-arrow">⟶</span>
            </div>
          </div>

          {/* High End Threshold */}
          <div className="threshold-card he">
            <div className="threshold-header">
              <span className="threshold-ident">{runway.heIdent || 'HE'}</span>
              <span className="threshold-label">High End</span>
            </div>
            <div className="threshold-details">
              {runway.heHeadingDegt && (
                <div className="detail-row">
                  <span className="detail-label"><FaCompass/> Heading</span>
                  <span className="detail-value">{formatHeading(runway.heHeadingDegt)}</span>
                </div>
              )}
              {runway.heElevationFt && (
                <div className="detail-row">
                  <span className="detail-label"><FaMountain/> Elevation</span>
                  <span className="detail-value">{runway.heElevationFt.toLocaleString()} ft</span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-label"><FiMapPin/> Latitude</span>
                <span className="detail-value">{runway.heLatitudeDeg?.toFixed(6) || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Longitude</span>
                <span className="detail-value">
                  {runway.heLongitudeDeg?.toFixed(6) || 'N/A'}
                </span>
              </div>
              {runway.heDisplacedThresholdFt && (
                <div className="detail-row displaced">
                  <span className="detail-label"> Displaced Threshold</span>
                  <span className="detail-value">{runway.heDisplacedThresholdFt} ft</span>
                </div>
              )}
              {runway.heLatitudeDeg && runway.heLongitudeDeg && (
                <div className="detail-row">
                  <a 
                    href={getGoogleEarthUrl(runway.heLatitudeDeg, runway.heLongitudeDeg, runway.heHeadingDegt)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="google-earth-link-small"
                  >
                    <FiGlobe /> View HE on Google Earth
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="actions-section">
        <div className="action-buttons">
          <Link 
            to={`/?airport=${airport.ident}&focus=true`} 
            className="btn-primary btn-large"
          >
            <FiMap /> View Airport on Map
          </Link>
          
          {googleEarthUrl && (
            <a 
              href={googleEarthUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-large"
            >
              <FiGlobe /> View Runway on Google Earth
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default RunwayDetailsPage;