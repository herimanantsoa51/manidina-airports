import React, { useState, useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { searchAirports } from '../../lib/api';

interface SearchBarProps {
  onAirportSelect: (airport: any) => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onAirportSelect }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length >= 2) {
      const timer = setTimeout(() => {
        performSearch();
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setResults([]);
      setShowResults(false);
    }
  }, [query]);

  const performSearch = async () => {
    setLoading(true);
    try {
      const data = await searchAirports(query, 10);
      setResults(data);
      setShowResults(true);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (airport: any) => {
    onAirportSelect(airport);
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  return (
    <div className="search-bar-container" ref={searchRef}>
      <div className="search-input-wrapper">
        <Search size={18} className="search-icon" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search airports (IATA, ICAO, name...)"
          className="search-input"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="search-clear-btn"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showResults && results.length > 0 && (
        <div className="search-results">
          {results.map((airport) => (
            <button
              key={airport.id}
              onClick={() => handleSelect(airport)}
              className="search-result-item"
            >
              <div className="search-result-codes">
                {airport.iataCode && (
                  <span className="code-badge iata">{airport.iataCode}</span>
                )}
                {airport.icaoCode && (
                  <span className="code-badge icao">{airport.icaoCode}</span>
                )}
              </div>
              <div className="search-result-info">
                <div className="search-result-name">{airport.name}</div>
                <div className="search-result-location">
                  {airport.municipality}, {airport.isoCountry}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {showResults && results.length === 0 && !loading && query.length >= 2 && (
        <div className="search-results">
          <div className="search-no-results">No airports found</div>
        </div>
      )}
    </div>
  );
};