export interface AirportLight {
  id: number;
  ident: string;
  iataCode: string | null;
  icaoCode: string | null;
  name: string;
  type: string;
  lat: number;
  lon: number;
  country: string;
}
// Extrait des modifications à apporter à types/airport.ts

export interface MapFilters {
  types: string[] | null;
  country: string | null;
  continent: string | null;
  regions: string[] | null;
}

export interface FetchAirportsParams {
  types?: string[];
  country?: string;
  continent?: string;
  regions?: string[];
  scheduled?: boolean;
  bounds?: MapBounds;
  limit?: number;
}
export interface AirportFull {
  id: number;
  ident: string;
  iataCode: string | null;
  icaoCode: string | null;
  gpsCode: string | null;
  localCode: string | null;
  name: string;
  type: string;
  municipality: string | null;
  latitudeDeg: number;
  longitudeDeg: number;
  elevationFt: number | null;
  continent: string;
  isoCountry: string;
  isoRegion: string | null;
  scheduledService: boolean;
  timezoneOffset: number | null;
  dst: string | null;
  tzDatabase: string | null;
  homeLink: string | null;
  wikipediaLink: string | null;
  keywords: string | null;
}

export interface Runway {
  id: number;
  leIdent: string;
  heIdent: string;
  lengthFt: number | null;
  widthFt: number | null;
  surface: string | null;
  lighted: boolean;
  closed: boolean;
}

export interface Frequency {
  id: number;
  type: string;
  description: string | null;
  frequencyMhz: number;
}

export interface RouteInfo {
  airlineName: string;
  airlineCode: string;
  destinationName?: string;
  destinationCode?: string;
  sourceName?: string;
  sourceCode?: string;
  stops: number;
}

export interface AirportStatistics {
  outgoingRoutes: number;
  incomingRoutes: number;
  totalRoutes: number;
}

export interface AirportDetailsResponse {
  airport: AirportFull;
  runways: Runway[];
  frequencies: Frequency[];
  statistics: AirportStatistics;
}

export interface AirportRoutesResponse {
  airport: {
    ident: string;
    name: string;
    iataCode: string | null;
  };
  direction: string;
  routes: RouteInfo[];
  count: number;
}
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}
export interface MapFilters {
  types: string[] | null;
  country: string | null;
}
export type AirportType =
  | 'large_airport'
  | 'medium_airport'
  | 'small_airport'
  | 'heliport'
  | 'seaplane_base'
  | 'closed_airport';

export interface FetchAirportsParams {
  types?: string[];
  country?: string;
  scheduled?: boolean;
  bounds?: MapBounds;
  limit?: number;
}

export interface ApiResponse<T> {
  airports?: T[];
  data?: T[];
  results?: T[];
  count?: number;
  total?: number;
  [key: string]: any;
}

export interface Statistics {
  airports: {
    total: number;
    scheduled: number;
    types: number;
  };
  geography: {
    countries: number;
    regions: number;
  };
  airlines: {
    total: number;
    active: number;
  };
  routes: {
    total: number;
    direct: number;
    withStops: number;
  };
  infrastructure: {
    runways: number;
    frequencies: number;
    navaids: number;
  };
}

export interface GroupedDestination {
  id: number;
  ident: string;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  city: string | null;
  country: string;
  latitude: number;
  longitude: number;
  flightCount: number;
  airlineCount: number;
  airlines: string | null;
  airlineCodes: string | null;
  aircraftNames: string | null;
  aircraftCodes: string | null;
}


export interface RouteOperator {
  routeId: number;
  airlineCode: string;
  stops: number;
  codeshare: boolean;
  airlineId: number | null;
  airlineName: string | null;
  airlineIata: string | null;
  airlineIcao: string | null;
  callsign: string | null;
  airlineCountry: string | null;
  aircraftNames: string | null;
  aircraftCodes: string | null;
  routeType: 'roundtrip' | 'outbound_only';
}


export interface RouteDetailsResponse {
  source: {
    ident: string;
    name: string;
    iataCode: string | null;
    icaoCode: string | null;
    city: string | null;
    country: string;
    latitude: number;
    longitude: number;
  };
  destination: {
    ident: string;
    name: string;
    iataCode: string | null;
    icaoCode: string | null;
    city: string | null;
    country: string;
    latitude: number;
    longitude: number;
  };
  operators: RouteOperator[];
  operatorCount: number;
}

export interface GroupedDestinationsResponse {
  airport: {
    ident: string;
    name: string;
    iataCode: string | null;
  };
  destinations: GroupedDestination[];
  count: number;
}

export interface AirlineDetails {
  id: number;
  name: string;
  alias: string | null;
  iataCode: string | null;
  icaoCode: string | null;
  callsign: string | null;
  country: string | null;
  countryName: string | null;
  active: boolean;
}

export interface AirlineRoute {
  routeId: number;
  sourceAirportCode: string;
  sourceAirportName: string;
  sourceCity: string | null;
  sourceCountry: string;
  destinationAirportCode: string;
  destinationAirportName: string;
  destinationCity: string | null;
  destinationCountry: string;
  stops: number;
  codeshare: boolean;
  aircraftCodes: string | null;
}

export interface AirlineAircraft {
  id: number;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  routeCount: number;
}

export interface AirlineStatistics {
  totalRoutes: number;
  directRoutes: number;
  countriesServed: number;
  airportsServed: number;
  aircraftTypes: number;
}

export interface AirlineDetailsResponse {
  airline: AirlineDetails;
  routes: AirlineRoute[];
  aircraft: AirlineAircraft[];
  statistics: AirlineStatistics;
  topDestinations: { id:number,code: string; name: string; count: number }[];
}

// ===== Aircraft Types =====
export interface Aircraft {
  id: number;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
}

export interface AircraftRoute {
  routeId: number;
  airlineId:number;
  airlineCode: string;
  airlineName: string | null;
  sourceCode: string;
  sourceName: string;
  sourceCity: string | null;
  destinationCode: string;
  destinationName: string;
  destinationCity: string | null;
  stops: number;
}

export interface AircraftStatistics {
  totalRoutes: number;
  airlinesUsing: number;
  countriesServed: number;
  airportsServed: number;
}

export interface AircraftDetailsResponse {
  aircraft: Aircraft;
  routes: AircraftRoute[];
  statistics: AircraftStatistics;
  topAirlines: { id:number,code: string; name: string; count: number }[];
}

// ===== Runway Details Types =====
export interface RunwayFull {
  id: number;
  airportRef: number;
  airportIdent: string;
  airportName: string;
  lengthFt: number | null;
  widthFt: number | null;
  surface: string | null;
  lighted: boolean;
  closed: boolean;
  leIdent: string | null;
  leLatitudeDeg: number | null;
  leLongitudeDeg: number | null;
  leElevationFt: number | null;
  leHeadingDegt: number | null;
  leDisplacedThresholdFt: number | null;
  heIdent: string | null;
  heLatitudeDeg: number | null;
  heLongitudeDeg: number | null;
  heElevationFt: number | null;
  heHeadingDegt: number | null;
  heDisplacedThresholdFt: number | null;
}

export interface RunwayDetailsResponse {
  runway: RunwayFull;
  airport: {
    ident: string;
    name: string;
    iataCode: string | null;
    icaoCode: string | null;
    municipality: string | null;
    country: string;
  };
}

// ===== Waypoint Types =====
export interface Waypoint {
  id: number;
  ident: string;
  countryCode: string;
  countryName: string;
  latitude: number;
  longitude: number;
}

// ===== Navaid Types =====
export interface Navaid {
  id: number;
  ident: string;
  name: string;
  type: string;
  frequencyKhz: number | null;
  latitudeDeg: number;
  longitudeDeg: number;
  elevationFt: number | null;
  isoCountry: string;
  associatedAirport: string | null;
  power: string | null;
}

export interface NavaidDetailsResponse {
  navaid: Navaid;
  associatedAirport: {
    ident: string;
    name: string;
    iataCode: string | null;
  } | null;
}

// ===== Map Data Types for Waypoints/Navaids =====
export interface MapDataResponse {
  airports: AirportLight[];
  waypoints?: Waypoint[];
  navaids?: Navaid[];
  count: number;
}

// ===== Cluster Entity Types =====
export type ClusterEntityType = 'airport' | 'navaid' | 'waypoint';

export interface ClusterEntity {
  id: number;
  ident: string;
  name: string;
  type: ClusterEntityType;
  lat: number;
  lon: number;
  country: string;
  // Champs spécifiques
  iataCode?: string | null;
  icaoCode?: string | null;
  airportType?: string; // large_airport, etc.
  navaidType?: string; // VOR, NDB, etc.
  frequencyKhz?: number | null;
  countryCode?: string;
  countryName?: string;
}
export interface AirportComment {
  id: number;
  threadRef: number | null;
  airportRef: number;
  airportIdent: string;
  date: string;
  memberNickname: string;
  subject: string | null;
  body: string;
  createdAt: string;
}

export interface CommentStatistics {
  totalComments: number;
  totalAirportsWithComments: number;
  totalContributors: number;
  averageCommentsPerAirport: number;
  recentCommentsCount: number;
}

export interface TopContributor {
  nickname: string;
  commentCount: number;
  airportCount: number;
  firstCommentDate: string;
  lastCommentDate: string;
}

// Ajouter à types/airport.ts

export interface Region {
  id: number;
  code: string;
  localCode: string;
  name: string;
  continent: string;
  isoCountry: string;
  wikipediaLink: string | null;
  keywords: string | null;
}

export interface RegionAirport {
  id: number;
  ident: string;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  type: string;
  municipality: string | null;
  latitude: number;
  longitude: number;
  scheduledService: boolean;
}

export interface RegionStatistics {
  total: number;
  scheduled: number;
  large: number;
  medium: number;
  small: number;
}

export interface RegionDetailsResponse {
  region: Region;
  airports: RegionAirport[];
  statistics: RegionStatistics;
}

export interface Country {
  id: number;
  isoCode: string;
  name: string;
  continent: string;
  wikipediaLink: string | null;
  keywords: string | null;
  dafifCode: string | null;
}

export interface CountryAirport {
  id: number;
  ident: string;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  type: string;
  municipality: string | null;
  latitude: number;
  longitude: number;
  scheduledService: boolean;
}

export interface CountryAirline {
  id: number;
  name: string;
  iataCode: string | null;
  icaoCode: string | null;
  routeCount: number;
}

export interface CountryStatistics {
  totalAirports: number;
  scheduledAirports: number;
  totalRegions: number;
  airlinesCount: number;
  runwaysCount: number;
}

export interface CountryDetailsResponse {
  country: Country;
  regions: Region[];
  airports: CountryAirport[];
  statistics: CountryStatistics;
  topAirlines: CountryAirline[];
}
