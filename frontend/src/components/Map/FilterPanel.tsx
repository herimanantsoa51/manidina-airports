import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { fetchCountries, fetchRegions } from '../../lib/api';

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  filters: MapFilters;
  onFiltersChange: (filters: MapFilters) => void;
  showNavaids: boolean;
  showWaypoints: boolean;
  onShowNavaidsChange: (show: boolean) => void;
  onShowWaypointsChange: (show: boolean) => void;
  navaidTypes: string[];
  onNavaidTypesChange: (types: string[]) => void;
}

export interface MapFilters {
  types: string[] | null;
  country: string | null;
  continent: string | null;
  regions: string[] | null;
}

const AIRPORT_TYPES = [
  'large_airport',
  'medium_airport',
  'small_airport',
  'heliport',
  'seaplane_base',
  'ballooport',
  'closed_airport'
];

const CONTINENTS = [
  { code: 'AF', name: 'Africa' },
  { code: 'AN', name: 'Antarctica' },
  { code: 'AS', name: 'Asia' },
  { code: 'EU', name: 'Europe' },
  { code: 'NA', name: 'North America' },
  { code: 'OC', name: 'Oceania' },
  { code: 'SA', name: 'South America' }
];

const NAVAID_TYPES = [
  'VOR', 'VORTAC', 'TACAN', 'VOR-DME', 'NDB', 'NDB-DME', 'DME'
];

export const FilterPanel: React.FC<FilterPanelProps> = ({
  isOpen,
  onClose,
  filters,
  onFiltersChange,
  showNavaids,
  showWaypoints,
  onShowNavaidsChange,
  onShowWaypointsChange,
  navaidTypes,
  onNavaidTypesChange
}) => {
  const [countries, setCountries] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(false);
  const [loadingRegions, setLoadingRegions] = useState(false);
  const [regionSearch, setRegionSearch] = useState('');
  const [regionLimit] = useState(1000); // Augmenté pour inclure plus de régions

  // Charger les pays quand le panneau s'ouvre OU quand le continent change
  useEffect(() => {
    if (isOpen) {
      loadCountries();
    }
  }, [isOpen, filters.continent]);

  // Charger les régions quand un pays OU un continent est sélectionné
  useEffect(() => {
    if (filters.country || filters.continent) {
      loadRegions();
    } else {
      // Si ni pays ni continent, vider les régions
      setRegions([]);
      onFiltersChange({ ...filters, regions: null });
    }
  }, [filters.country, filters.continent]);

  const loadCountries = async () => {
    setLoadingCountries(true);
    try {
      const params: any = { limit: 300, sort: 'name' }; // Trier par nom pour faciliter la recherche
      if (filters.continent) {
        params.continent = filters.continent;
      }
      const data = await fetchCountries(params);
      setCountries(data);
    } catch (error) {
      console.error('Error loading countries:', error);
    } finally {
      setLoadingCountries(false);
    }
  };

  const loadRegions = async () => {
    setLoadingRegions(true);
    try {
      const data = await fetchRegions(
        filters.country || undefined,
        filters.continent || undefined,
        regionLimit
      );
      setRegions(data);
    } catch (error) {
      console.error('Error loading regions:', error);
      setRegions([]);
    } finally {
      setLoadingRegions(false);
    }
  };

  const toggleAirportType = (type: string) => {
    const current = filters.types || [];
    const newTypes = current.includes(type)
      ? current.filter(t => t !== type)
      : [...current, type];
    onFiltersChange({ ...filters, types: newTypes.length > 0 ? newTypes : null });
  };

  const toggleNavaidType = (type: string) => {
    const newTypes = navaidTypes.includes(type)
      ? navaidTypes.filter(t => t !== type)
      : [...navaidTypes, type];
    onNavaidTypesChange(newTypes);
  };

  const toggleRegion = (regionCode: string) => {
    const current = filters.regions || [];
    const newRegions = current.includes(regionCode)
      ? current.filter(r => r !== regionCode)
      : [...current, regionCode];
    onFiltersChange({ ...filters, regions: newRegions.length > 0 ? newRegions : null });
  };

  const selectAllRegions = () => {
    if (regions.length > 0) {
      const allRegionCodes = regions.map(r => r.code);
      onFiltersChange({ ...filters, regions: allRegionCodes });
    }
  };

  const clearRegions = () => {
    onFiltersChange({ ...filters, regions: null });
  };

  const clearAllFilters = () => {
    onFiltersChange({ types: null, country: null, continent: null, regions: null });
    onShowNavaidsChange(true);
    onShowWaypointsChange(true);
    onNavaidTypesChange([]);
    setRegionSearch('');
  };

  // Filtrer les régions par recherche
  const filteredRegions = regionSearch
    ? regions.filter(region =>
        region.name?.toLowerCase().includes(regionSearch.toLowerCase()) ||
        region.code?.toLowerCase().includes(regionSearch.toLowerCase()) ||
        region.local_code?.toLowerCase().includes(regionSearch.toLowerCase())
      )
    : regions;

  const activeFilterCount = 
    (filters.types?.length || 0) +
    (filters.country ? 1 : 0) +
    (filters.continent ? 1 : 0) +
    (filters.regions?.length || 0) +
    (!showNavaids ? 1 : 0) +
    (!showWaypoints ? 1 : 0) +
    navaidTypes.length;

  if (!isOpen) return null;

  return (
    <>
      <div className="filter-overlay" onClick={onClose} />
      <div className="filter-panel">
        <div className="filter-header">
          <h3>Map Filters</h3>
          <button onClick={onClose} className="btn-icon">
            <X size={20} />
          </button>
        </div>

        <div className="filter-content">
          {/* Quick Actions */}
          <div className="filter-section">
            <div className="filter-actions">
              <button onClick={clearAllFilters} className="btn-clear">
                Clear All {activeFilterCount > 0 && `(${activeFilterCount})`}
              </button>
            </div>
          </div>

          {/* Continent Filter */}
          <div className="filter-section">
            <label className="filter-label">Continent</label>
            <select
              value={filters.continent || ''}
              onChange={(e) => {
                onFiltersChange({ 
                  ...filters, 
                  continent: e.target.value || null,
                  country: null, // Reset country when continent changes
                  regions: null  // Reset regions when continent changes
                });
                setRegionSearch(''); // Reset la recherche
              }}
              className="filter-select"
            >
              <option value="">All Continents</option>
              {CONTINENTS.map(c => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Country Filter */}
          <div className="filter-section">
            <label className="filter-label">Country</label>
            <select
              value={filters.country || ''}
              onChange={(e) => {
                onFiltersChange({ 
                  ...filters, 
                  country: e.target.value || null,
                  regions: null // Reset regions when country changes
                });
                setRegionSearch(''); // Reset la recherche
              }}
              className="filter-select"
              disabled={loadingCountries}
            >
              <option value="">All Countries</option>
              {countries.map(c => (
                <option key={c.isoCode} value={c.isoCode}>
                  {c.name} ({c.isoCode})
                </option>
              ))}
            </select>
            {loadingCountries && <span className="loading-text">Loading...</span>}
          </div>

          {/* Region Filter - Only shown when country OR continent is selected */}
          {(filters.country || filters.continent) && (
            <div className="filter-section">
              <div className="filter-section-header">
                <label className="filter-label">Regions</label>
                <div className="filter-actions-sm">
                  <button 
                    onClick={selectAllRegions} 
                    className="btn-text-sm"
                    disabled={loadingRegions || regions.length === 0}
                  >
                    Select All
                  </button>
                  <button 
                    onClick={clearRegions} 
                    className="btn-text-sm"
                    disabled={!filters.regions || filters.regions.length === 0}
                  >
                    Clear
                  </button>
                </div>
              </div>
              
              {/* Search box pour les régions */}
              <input
                type="text"
                placeholder="Search regions..."
                value={regionSearch}
                onChange={(e) => setRegionSearch(e.target.value)}
                className="filter-search"
                disabled={loadingRegions}
              />
              
              {loadingRegions ? (
                <div className="loading-text">Loading regions...</div>
              ) : regions.length === 0 ? (
                <div className="empty-message">
                  No regions found for the selected {filters.country ? 'country' : 'continent'}
                </div>
              ) : (
                <>
                  <div className="region-info">
                    <small>
                      Showing {filteredRegions.length} of {regions.length} regions
                      {filters.regions && filters.regions.length > 0 && 
                        ` (${filters.regions.length} selected)`}
                    </small>
                  </div>
                  
                  <div className="filter-region-list">
                    {filteredRegions.slice(0, 20).map(region => (
                      <label key={region.code} className="filter-checkbox-sm">
                        <input
                          type="checkbox"
                          checked={filters.regions?.includes(region.code) || false}
                          onChange={() => toggleRegion(region.code)}
                        />
                        <span>
                          {region.name}
                          {region.local_code && region.local_code !== region.code && 
                            ` (${region.local_code})`}
                        </span>
                      </label>
                    ))}
                    
                    {filteredRegions.length > 20 && (
                      <div className="region-more">
                        <small>
                          ... and {filteredRegions.length - 20} more regions. 
                          Use search to find specific regions.
                        </small>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Airport Types */}
          <div className="filter-section">
            <label className="filter-label">Airport Types</label>
            <div className="filter-checkbox-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={filters.types === null}
                  onChange={() => onFiltersChange({ ...filters, types: null })}
                />
                <span>Show All Types</span>
              </label>
              {AIRPORT_TYPES.map(type => (
                <label key={type} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={filters.types?.includes(type) || false}
                    onChange={() => toggleAirportType(type)}
                  />
                  <span>{type.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Navigation Aids */}
          <div className="filter-section">
            <label className="filter-label">Navigation Aids</label>
            <div className="filter-checkbox-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={showNavaids}
                  onChange={(e) => onShowNavaidsChange(e.target.checked)}
                />
                <span>Show Navaids (zoom ≥ 6)</span>
              </label>
              {showNavaids && (
                <div className="filter-sub-group">
                  <label className="filter-sub-label">Navaid Types</label>
                  {NAVAID_TYPES.map(type => (
                    <label key={type} className="filter-checkbox-sm">
                      <input
                        type="checkbox"
                        checked={navaidTypes.includes(type)}
                        onChange={() => toggleNavaidType(type)}
                      />
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Waypoints */}
          <div className="filter-section">
            <label className="filter-label">Waypoints</label>
            <div className="filter-checkbox-group">
              <label className="filter-checkbox">
                <input
                  type="checkbox"
                  checked={showWaypoints}
                  onChange={(e) => onShowWaypointsChange(e.target.checked)}
                />
                <span>Show Waypoints (zoom ≥ 7)</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};