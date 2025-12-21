import axios, {type AxiosInstance, AxiosError,type AxiosResponse } from 'axios';
import { API_BASE_URL } from './constants';
import type { 
  AirportLight, 
  FetchAirportsParams,
  ApiResponse,
  Statistics,
  AirportDetailsResponse,
  AirportRoutesResponse,
  RouteInfo,
  GroupedDestinationsResponse,
  RouteDetailsResponse,
  AirlineDetailsResponse,
  AircraftDetailsResponse,
  RunwayDetailsResponse,
  Waypoint,
  Navaid,
  AirportComment,
  CommentStatistics,
  TopContributor,
  RegionDetailsResponse, 
  CountryDetailsResponse
} from '../types/airport';

// Configuration de l'instance Axios
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Intercepteur pour logger les erreurs
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Récupère les données optimisées pour la carte avec stratégie intelligente
 */


/**
 * NOUVELLE: Récupère les aéroports par tuiles (tile-based loading)
 * Cette approche est plus efficace pour les grandes quantités de données
 */
export const fetchAirportsByTile = async (
  zoom: number,
  x: number,
  y: number,
  filters?: {
    types?: string[];
    country?: string;
    scheduled?: boolean;
  }
): Promise<AirportLight[]> => {
  try {
    const queryParams = new URLSearchParams();
    if (filters?.types){
        filters.types.forEach(element=>{
          queryParams.append('type', element);
        });
    } 
    if (filters?.country) queryParams.append('country', filters.country);
    if (filters?.scheduled !== undefined) {
      queryParams.append('scheduled', String(filters.scheduled));
    }

    const response = await api.get<ApiResponse<AirportLight>>(
      `/airports/tiles/${zoom}/${x}/${y}?${queryParams}`
    );
    
    return response.data.airports || [];
  } catch (error) {
    console.error(`Error fetching tile ${zoom}/${x}/${y}:`, error);
    return []; // Retourner un tableau vide en cas d'erreur
  }
};

/**
 * Récupère les détails complets d'un aéroport
 */
export const fetchAirportDetails = async (
  ident: string
): Promise<AirportDetailsResponse> => {
  try {
    const response = await api.get<AirportDetailsResponse>(
      `/airports/${ident}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching airport ${ident}:`, error);
    throw error;
  }
};

/**
 * Recherche d'aéroports
 */
export const searchAirports = async (
  query: string,
  limit: number = 20
): Promise<AirportLight[]> => {
  try {
    const response = await api.get<ApiResponse<AirportLight>>(
      `/airports/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.data.results || [];
  } catch (error) {
    console.error('Error searching airports:', error);
    throw error;
  }
};

/**
 * Récupère les statistiques globales
 */
export const fetchStatistics = async (): Promise<Statistics> => {
  try {
    const response = await api.get<Statistics>('/statistics/overview');
    return response.data;
  } catch (error) {
    console.error('Error fetching statistics:', error);
    throw error;
  }
};

/**
 * Récupère les pays
 */


/**
 * Récupère les routes d'un aéroport
 */
export const fetchAirportRoutes = async (
  ident: string,
  direction?: 'incoming' | 'outgoing' | 'both',
  limit: number = 100
): Promise<RouteInfo[]> => {
  try {
    const queryParams = new URLSearchParams();
    if (direction) queryParams.append('direction', direction);
    queryParams.append('limit', String(limit));

    const response = await api.get<AirportRoutesResponse>(
      `/airports/${ident}/routes?${queryParams}`);
    return response.data.routes || [];
  } catch (error) {
    console.error(`Error fetching routes for ${ident}:`, error);
    return [];
  }
};

/**
 * Récupère les destinations groupées depuis un aéroport
 */
export const fetchGroupedDestinations = async (
  ident: string,
  limit: number = 200
): Promise<GroupedDestinationsResponse> => {
  try {
    const response = await api.get<GroupedDestinationsResponse>(
      `/routes/destinations/${ident}?limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching grouped destinations for ${ident}:`, error);
    throw error;
  }
};

/**
 * Récupère les détails d'une route entre deux aéroports
 */
export const fetchRouteDetails = async (
  source: string,
  destination: string
): Promise<RouteDetailsResponse> => {
  try {
    const response = await api.get<RouteDetailsResponse>(
      `/routes/details/${source}/${destination}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching route details ${source} -> ${destination}:`, error);
    throw error;
  }
};

/**
 * Récupère les détails d'une compagnie aérienne
 */
export const fetchAirlineDetails = async (
  airlineId: number
): Promise<AirlineDetailsResponse> => {
  try {
    const response = await api.get<AirlineDetailsResponse>(
      `/airlines/${airlineId}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching airline details for ${airlineId}:`, error);
    throw error;
  }
};

/**
 * Récupère les détails d'un type d'avion
 */
export const fetchAircraftDetails = async (
  aircraftId: number
): Promise<AircraftDetailsResponse> => {
  try {
    const response = await api.get<AircraftDetailsResponse>(
      `/aircraft/${aircraftId}`
    );
    console.log(response.data);
    return response.data;
  } catch (error) {
    console.error(`Error fetching aircraft details for ${aircraftId}:`, error);
    throw error;
  }
};

/**
 * Recherche d'avions
 */
export const searchAircraft = async (
  query: string,
  limit: number = 20
): Promise<any[]> => {
  try {
    const response = await api.get(
      `/aircraft/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.data.results || response.data || [];
  } catch (error) {
    console.error('Error searching aircraft:', error);
    throw error;
  }
};

/**
 * Récupère tous les types d'avions
 */
export const fetchAllAircraft = async (
  limit: number = 500
): Promise<any[]> => {
  try {
    const response = await api.get(`/aircraft?limit=${limit}`);
    return response.data.data || response.data || [];
  } catch (error) {
    console.error('Error fetching all aircraft:', error);
    throw error;
  }
};

/**
 * Récupère les détails d'une piste
 */
export const fetchRunwayDetails = async (
  runwayId: number
): Promise<RunwayDetailsResponse> => {
  try {
    const response = await api.get<RunwayDetailsResponse>(
      `/runways/${runwayId}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching runway details for ${runwayId}:`, error);
    throw error;
  }
};

/**
 * Récupère les waypoints dans une zone géographique (optimisé pour la carte)
 */
export const fetchWaypoints = async (
  params: {
    minLat?: number;
    maxLat?: number;
    minLon?: number;
    maxLon?: number;
    country?: string;
    limit?: number;
  } = {}
): Promise<Waypoint[]> => {
  try {
    const queryParams = new URLSearchParams();
    if (params.minLat !== undefined) queryParams.append('minLat', String(params.minLat));
    if (params.maxLat !== undefined) queryParams.append('maxLat', String(params.maxLat));
    if (params.minLon !== undefined) queryParams.append('minLon', String(params.minLon));
    if (params.maxLon !== undefined) queryParams.append('maxLon', String(params.maxLon));
    if (params.country) queryParams.append('country', params.country);
    if (params.limit) queryParams.append('limit', String(params.limit));

    // Utiliser l'endpoint map-data optimisé
    const response = await api.get(`/waypoints/map-data?${queryParams}`);
    
    // Le nouvel endpoint retourne { waypoints: [...], count, limit }
    if (response.data && Array.isArray(response.data.waypoints)) {
      // Mapper les données légères vers le format Waypoint
      return response.data.waypoints.map((wp: any) => ({
        id: wp.id,
        ident: wp.ident,
        latitude: wp.lat,
        longitude: wp.lon,
        countryCode: wp.country,
        countryName: wp.country
      }));
    }
    return [];
  } catch (error) {
    console.error('Error fetching waypoints:', error);
    return [];
  }
};

/**
 * Récupère les navaids dans une zone géographique (optimisé pour la carte)
 */


/**
 * Récupère les détails d'un navaid
 */
export const fetchNavaidDetails = async (
  navaidId: number
): Promise<Navaid> => {
  try {
    const response = await api.get<Navaid>(`/navaids/${navaidId}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching navaid details for ${navaidId}:`, error);
    throw error;
  }
};

/**
 * Récupère les détails d'un waypoint
 */
export const fetchWaypointDetails = async (
  waypointId: number
): Promise<Waypoint> => {
  try {
    const response = await api.get<Waypoint>(`/waypoints/${waypointId}`);
    return response.data;
  } catch (error) {
    console.error(`Error fetching waypoint details for ${waypointId}:`, error);
    throw error;
  }
};

/**
 * Type guard pour vérifier si une erreur est une AxiosError
 */
export const isAxiosError = (error: any): error is AxiosError => {
  return error.isAxiosError === true;
};

/**
 * Extrait le message d'erreur d'une erreur API
 */
export const getErrorMessage = (error: unknown): string => {
  if (isAxiosError(error)) {
    return error.response?.statusText || error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
};
// Add to src/lib/api.ts

/**
 * Récupère les commentaires d'un aéroport
 */
export const fetchAirportComments = async (
  ident: string,
  limit: number = 50
): Promise<AirportComment[]> => {
  try {
    const response = await api.get(
      `/airports/${ident}/comments?limit=${limit}`
    );
    console.log(response.data.comments);
    return response.data.comments || [];
  } catch (error) {
    console.error(`Error fetching comments for ${ident}:`, error);
    return [];
  }
};

/**
 * Récupère les commentaires récents
 */
export const fetchRecentComments = async (
  limit: number = 20
): Promise<AirportComment[]> => {
  try {
    const response = await api.get<AirportComment[]>(
      `/comments/recent?limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching recent comments:', error);
    return [];
  }
};

/**
 * Recherche dans les commentaires
 */
export const searchComments = async (
  query: string,
  limit: number = 50
): Promise<AirportComment[]> => {
  try {
    const response = await api.get<AirportComment[]>(
      `/comments/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error('Error searching comments:', error);
    return [];
  }
};

/**
 * Récupère les commentaires d'un utilisateur
 */
export const fetchUserComments = async (
  nickname: string,
  limit: number = 50
): Promise<AirportComment[]> => {
  try {
    const response = await api.get<AirportComment[]>(
      `/comments/user/${encodeURIComponent(nickname)}?limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error(`Error fetching comments for user ${nickname}:`, error);
    return [];
  }
};

/**
 * Récupère les statistiques des commentaires
 */
export const fetchCommentStatistics = async (): Promise<CommentStatistics> => {
  try {
    const response = await api.get<CommentStatistics>('/comments/statistics');
    return response.data;
  } catch (error) {
    console.error('Error fetching comment statistics:', error);
    throw error;
  }
};

/**
 * Récupère les meilleurs contributeurs
 */
export const fetchTopContributors = async (
  limit: number = 10
): Promise<TopContributor[]> => {
  try {
    const response = await api.get<TopContributor[]>(
      `/comments/top-contributors?limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching top contributors:', error);
    return [];
  }
};
;

export const fetchRegionDetails = async (code: string): Promise<RegionDetailsResponse> => {
  const response = await api.get<RegionDetailsResponse>(`/regions/${code}`);
  return response.data;
};

export const fetchCountryDetails = async (isoCode: string): Promise<CountryDetailsResponse> => {
  const response = await api.get<CountryDetailsResponse>(`/countries/${isoCode}`);
  return response.data;
};







// Extrait des modifications à apporter à lib/api.ts

/**
 * Récupère les données optimisées pour la carte avec stratégie intelligente
 * MISE À JOUR: Support des nouveaux filtres (continent, regions)
 */
export const fetchAirportsForMap = async (
  params: FetchAirportsParams = {}
): Promise<AirportLight[]> => {
  const {
    types,
    country,
    continent,
    regions,
    scheduled = false,
    bounds,
    limit = 10000
  } = params;

  const queryParams = new URLSearchParams();
  
  if (types) {
    types.forEach(type => {
      queryParams.append('type', type);
    });
  }
  
  if (country) queryParams.append('country', country);
  if (continent) queryParams.append('continent', continent);
  
  if (regions && regions.length > 0) {
    regions.forEach(region => {
      queryParams.append('region', region);
    });
  }
  
  if (scheduled !== null) queryParams.append('scheduled', String(scheduled));
  queryParams.append('limit', String(limit));

  if (bounds) {
    queryParams.append('minLat', String(bounds.south));
    queryParams.append('maxLat', String(bounds.north));
    queryParams.append('minLon', String(bounds.west));
    queryParams.append('maxLon', String(bounds.east));
  }

  try {
    const response = await api.get<ApiResponse<AirportLight>>(
      `/airports/map-data?${queryParams}`
    );
    
    const airports = response.data.airports || response.data.data || [];
    
    console.log(`📍 Loaded ${airports.length} airports from API`);
    
    return airports;
  } catch (error) {
    console.error('Error fetching airports for map:', error);
    throw error;
  }
};

/**
 * Récupère les navaids avec support du filtrage par type
 * MISE À JOUR: Support du filtrage par types multiples
 */
// Dans lib/api.ts - Correction de fetchNavaids

/**
 * Récupère les navaids avec support du filtrage par type
 * CORRIGÉ: Support des types multiples et du country
 */
export const fetchNavaids = async (
  params: {
    minLat?: number;
    maxLat?: number;
    minLon?: number;
    maxLon?: number;
    country?: string;
    types?: string[]; // CHANGÉ: accepte un tableau
    limit?: number;
  } = {}
): Promise<Navaid[]> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (params.minLat !== undefined) queryParams.append('minLat', String(params.minLat));
    if (params.maxLat !== undefined) queryParams.append('maxLat', String(params.maxLat));
    if (params.minLon !== undefined) queryParams.append('minLon', String(params.minLon));
    if (params.maxLon !== undefined) queryParams.append('maxLon', String(params.maxLon));
    
    // CORRECTION: Ajouter le country
    if (params.country) {
      queryParams.append('country', params.country);
    }
    
    // CORRECTION: Gérer les types multiples
    if (params.types && params.types.length > 0) {
      // Envoyer chaque type individuellement
      params.types.forEach(type => {
        queryParams.append('type', type);
      });
    }
    
    if (params.limit) queryParams.append('limit', String(params.limit));

    console.log('🛰️ Fetching navaids:', queryParams.toString());

    const response = await api.get(`/navaids/map-data?${queryParams}`);
    
    if (response.data && Array.isArray(response.data.navaids)) {
      return response.data.navaids.map((nav: any) => ({
        id: nav.id,
        ident: nav.ident,
        name: nav.name,
        type: nav.type,
        frequencyKhz: nav.frequencyKhz,
        latitudeDeg: nav.lat,
        longitudeDeg: nav.lon,
        isoCountry: nav.country,
        power: nav.power
      }));
    }
    return [];
  } catch (error) {
    console.error('Error fetching navaids:', error);
    return [];
  }
};
/**
 * Récupère les pays avec support du filtrage par continent
 */
export const fetchCountries = async (
  params: {
    continent?: string;
    sort?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<any[]> => {
  try {
    const queryParams = new URLSearchParams();
    if (params.continent) queryParams.append('continent', params.continent);
    if (params.sort) queryParams.append('sort', params.sort);
    if (params.limit) queryParams.append('limit', String(params.limit));
    if (params.offset) queryParams.append('offset', String(params.offset));

    const response = await api.get(`/countries?${queryParams}`);
    return response.data || [];
  } catch (error) {
    console.error('Error fetching countries:', error);
    throw error;
  }
};

/**
 * NOUVEAU: Récupère les régions d'un pays
 */
export const fetchRegions = async (
  countryCode?: string,
  continentCode?: string,
  limit: number = 1000
): Promise<any[]> => {
  try {
    const queryParams = new URLSearchParams();
    if (countryCode) queryParams.append('country', countryCode);
    if (continentCode) queryParams.append('continent', continentCode);
    queryParams.append('limit', String(limit));

    const response = await api.get(`/regions?${queryParams}`);
    console.log(`Fetched regions for country:${countryCode}, continent:${continentCode}`, response.data);
    return response.data.data || [];
  } catch (error) {
    console.error(`Error fetching regions for country:${countryCode}, continent:${continentCode}:`, error);
    return [];
  }
};

// Ajouter ces méthodes à lib/api.ts

/**
 * Recherche globale multi-entités
 */
export const globalSearch = async (
  query: string,
  limit: number = 10
): Promise<any> => {
  try {
    const response = await api.get(
      `/search/global?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return response.data;
  } catch (error) {
    console.error('Error in global search:', error);
    throw error;
  }
};

/**
 * Recherche avancée avec filtres
 */
export const advancedSearch = async (
  entity: 'airports' | 'routes' | 'aircraft' | 'navaids' | 'waypoints',
  filters: Record<string, any>
): Promise<any> => {
  try {
    const queryParams = new URLSearchParams({ entity });
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        queryParams.append(key, String(value));
      }
    });

    const response = await api.get(`/search/advanced?${queryParams}`);
    return response.data;
  } catch (error) {
    console.error('Error in advanced search:', error);
    throw error;
  }
};

/**
 * Requêtes analytiques spécialisées
 */
export const analyticsQuery = async (
  queryType: 'aircraft_by_country' | 'routes_by_aircraft' | 'busiest_airports' | 'airline_coverage',
  params: Record<string, any>
): Promise<any> => {
  try {
    const queryParams = new URLSearchParams({ type: queryType });
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        queryParams.append(key, String(value));
      }
    });

    const response = await api.get(`/search/analytics?${queryParams}`);
    return response.data;
  } catch (error) {
    console.error('Error in analytics query:', error);
    throw error;
  }
};

/**
 * Avions passant par un pays
 */
export const fetchAircraftByCountry = async (
  countryCode: string,
  limit: number = 100
): Promise<any[]> => {
  try {
    const result = await analyticsQuery('aircraft_by_country', { 
      country: countryCode, 
      limit 
    });
    return result.aircraft || [];
  } catch (error) {
    console.error(`Error fetching aircraft for country ${countryCode}:`, error);
    return [];
  }
};

/**
 * Routes utilisant un type d'avion
 */
export const fetchRoutesByAircraft = async (
  aircraftId: number,
  limit: number = 100
): Promise<any> => {
  try {
    return await analyticsQuery('routes_by_aircraft', { 
      aircraftId, 
      limit 
    });
  } catch (error) {
    console.error(`Error fetching routes for aircraft ${aircraftId}:`, error);
    throw error;
  }
};

/**
 * Aéroports les plus connectés
 */
export const fetchBusiestAirports = async (
  limit: number = 50
): Promise<any[]> => {
  try {
    const result = await analyticsQuery('busiest_airports', { limit });
    return result.airports || [];
  } catch (error) {
    console.error('Error fetching busiest airports:', error);
    return [];
  }
};

/**
 * Couverture d'une compagnie
 */
export const fetchAirlineCoverage = async (
  airlineId: number
): Promise<any> => {
  try {
    return await analyticsQuery('airline_coverage', { airlineId });
  } catch (error) {
    console.error(`Error fetching airline coverage for ${airlineId}:`, error);
    throw error;
  }
};
export default api;