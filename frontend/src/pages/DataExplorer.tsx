import { useState } from 'react';
import { Search, Database } from 'lucide-react';
import AirportSearch from './search/AirportSearch';
import RunwaySearch from './search/RunwaySearch';
import FrequencySearch from './search/FrequencySearch';
import NavaidSearch from './search/NavaidSearch';
import RouteSearch from './search/RouteSearch';
import AircraftSearch from './search/AircraftSearch';
import WaypointSearch from './search/WaypointSearch';
import AirlineSearch from './search/AirlineSearch';
import '../styles/DataExplorer.css';

type EntityType = 'airports' | 'runways' | 'frequencies' | 'navaids' | 'routes' | 'aircraft' | 'waypoints' | 'airlines';

export function DataExplorer() {
  const [activeEntity, setActiveEntity] = useState<EntityType>('airports');
  const [globalQuery, setGlobalQuery] = useState('');

  const entities: { value: EntityType; label: string }[] = [
    { value: 'airports', label: 'Airports' },
    { value: 'runways', label: 'Runways' },
    { value: 'frequencies', label: 'Frequencies' },
    { value: 'navaids', label: 'Navaids' },
    { value: 'routes', label: 'Routes' },
    { value: 'aircraft', label: 'Aircraft' },
    { value: 'waypoints', label: 'Waypoints' },
    { value: 'airlines', label: 'Airlines' }
  ];

  const renderSearchComponent = () => {
    switch (activeEntity) {
      case 'airports':
        return <AirportSearch />;
      case 'runways':
        return <RunwaySearch />;
      case 'frequencies':
        return <FrequencySearch />;
      case 'navaids':
        return <NavaidSearch />;
      case 'routes':
        return <RouteSearch />;
      case 'aircraft':
        return <AircraftSearch />;
      case 'waypoints':
        return <WaypointSearch />;
      case 'airlines':
        return <AirlineSearch />;
      default:
        return <AirportSearch />;
    }
  };

  return (
    <div className="advanced-search">
      <div className="search-container">
        <div className="search-header">
          <div className="header-left">
            <Database className="header-icon" />
            <div>
              <h1>Advanced Search</h1>
              <p>Search and filter aviation database with complex queries</p>
            </div>
          </div>
        </div>

        <div className="entity-selector">
          <label>Search in:</label>
          <div className="entity-tabs">
            {entities.map(entity => (
              <button
                key={entity.value}
                className={`entity-tab ${activeEntity === entity.value ? 'active' : ''}`}
                onClick={() => setActiveEntity(entity.value)}
              >
                {entity.label}
              </button>
            ))}
          </div>
        </div>

        <div className="search-content">
          {renderSearchComponent()}
        </div>
      </div>
    </div>
  );
}