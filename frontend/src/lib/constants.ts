export const API_BASE_URL = 'http://localhost:7070/api';
export const TILES_URL = 'http://localhost:7070/tiles/{z}/{x}/{y}.png';

export const AIRPORT_TYPES = {
  LARGE: 'large_airport',
  MEDIUM: 'medium_airport',
  SMALL: 'small_airport',
  HELIPORT: 'heliport',
  SEAPLANE: 'seaplane_base'
} as const;

export type AirportTypeValue = typeof AIRPORT_TYPES[keyof typeof AIRPORT_TYPES];

export const MAP_CONFIG = {
  DEFAULT_CENTER: [20, 0] as [number, number],
  DEFAULT_ZOOM: 2,
  MIN_ZOOM: 2,
  MAX_ZOOM: 8,
  MAX_AIRPORTS_DISPLAY: 5000    
} as const;