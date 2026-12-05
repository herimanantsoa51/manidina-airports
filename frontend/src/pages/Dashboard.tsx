import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CloudSun,
  Database,
  Globe2,
  Linkedin,
  Map,
  Navigation,
  Plane,
  RadioTower,
  Route,
  Search,
  Sparkles,
  Wind,
} from 'lucide-react';
import { API_BASE_URL } from '../lib/constants';
import '../styles/Dashboard.css';

type AnyRecord = Record<string, any>;

const fallbackOverview: AnyRecord = {
  totalRecords: 410526,
  continents: 7,
  airports: { total: 84014, scheduled: 4584, types: 7 },
  geography: { countries: 250, regions: 3941 },
  airlines: { total: 6162, active: 0 },
  routes: { total: 67631, direct: 0, withStops: 0 },
  dataset: {
    airports: 84014,
    routes: 67631,
    airlines: 6162,
    waypoints: 51043,
    navigationAids: 11010,
    frequencies: 30168,
    runways: 47215,
    aircraftTypes: 298,
    countries: 250,
    regions: 3941,
    airportComments: 15595,
    routeAircraftLinks: 93199,
  },
  airportTypes: [
    { type: 'small_airport', count: 42432 },
    { type: 'heliport', count: 22154 },
    { type: 'closed_airport', count: 12743 },
    { type: 'medium_airport', count: 4902 },
    { type: 'seaplane_base', count: 1236 },
    { type: 'large_airport', count: 489 },
    { type: 'balloonport', count: 58 },
  ],
};

const datasetLabels: Array<[string, string]> = [
  ['airports', 'Airports'],
  ['routes', 'Routes'],
  ['airlines', 'Airlines'],
  ['waypoints', 'Waypoints'],
  ['navigationAids', 'Navigation aids'],
  ['frequencies', 'Frequencies'],
  ['runways', 'Runways'],
  ['aircraftTypes', 'Aircraft types'],
  ['countries', 'Countries'],
  ['regions', 'Regions'],
  ['airportComments', 'Airport comments'],
  ['routeAircraftLinks', 'Route-aircraft links'],
];

const dataSources = [
  {
    name: 'Kaggle datasets',
    status: 'Merged into dataset',
    text: 'We search Kaggle files for aviation datasets and merge useful records with the other sources below.',
    href: 'https://www.kaggle.com/datasets?search=aviation',
  },
  {
    name: 'OurAirports and OpenFlights',
    status: 'Connected',
    text: 'Airports, runways, frequencies, navigation aids, airlines and routes already powering Manidina Aviation.',
    href: 'https://ourairports.com/data/',
  },
  {
    name: 'NOAA Aviation Weather Center',
    status: 'Live now, no key',
    text: 'METAR and TAF weather for Antananarivo, Doha, Paris, London, Dubai and New York, refreshed through our server.',
    href: 'https://aviationweather.gov/data/api/',
  },
  {
    name: 'adsb.lol',
    status: 'Live now, no key',
    text: 'Live ADS-B aircraft around Antananarivo, Doha, Paris and Johannesburg, with callsign, type, altitude and speed.',
    href: 'https://adsb.lol/',
  },
  {
    name: 'OpenStreetMap',
    status: 'Connected, no key',
    text: 'Base map, coastlines, borders and place context for the aviation atlas.',
    href: 'https://www.openstreetmap.org/',
  },
  {
    name: 'OpenSky Network',
    status: 'No key, rate limited',
    text: 'Anonymous live ADS-B is available, but the shared limit was already exhausted when tested, so adsb.lol is used first.',
    href: 'https://opensky-network.org/',
  },
  {
    name: 'Wikidata',
    status: 'No key, rate limited',
    text: 'Airport opening years, namesakes, images and structured facts under CC0, to connect with careful caching.',
    href: 'https://www.wikidata.org/',
  },
  {
    name: 'OpenAIP',
    status: 'Connected',
    text: 'Madagascar airspaces, airports, navigation aids and obstacles, verified through the OpenAIP API on 5 December 2026.',
    href: 'https://www.openaip.net/docs',
  },
];

function formatNumber(value: unknown): string {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number.toLocaleString('en-US') : '0';
}

function prettyType(type: string): string {
  return type.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function BarList({ items, valueKey, labelKey }: { items: AnyRecord[]; valueKey: string; labelKey: string }) {
  const max = Math.max(...items.map((item) => Number(item[valueKey] ?? 0)), 1);
  return (
    <div className="dashboard-bars">
      {items.map((item) => {
        const value = Number(item[valueKey] ?? 0);
        return (
          <div className="dashboard-bar-row" key={`${item[labelKey]}-${value}`}>
            <div className="dashboard-bar-label">
              <span>{prettyType(String(item[labelKey] ?? 'Unknown'))}</span>
              <strong>{formatNumber(value)}</strong>
            </div>
            <div className="dashboard-bar-track">
              <div style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Dashboard() {
  const [dashboard, setDashboard] = useState<AnyRecord | null>(null);
  const [weather, setWeather] = useState<AnyRecord | null>(null);
  const [traffic, setTraffic] = useState<AnyRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetch(`${API_BASE_URL}/statistics/dashboard`).then((response) => {
        if (!response.ok) throw new Error('Dashboard statistics unavailable');
        return response.json();
      }),
      fetch(`${API_BASE_URL}/weather/hubs`).then((response) => {
        if (!response.ok) throw new Error('Weather unavailable');
        return response.json();
      }),
      fetch(`${API_BASE_URL}/traffic/hubs`).then((response) => {
        if (!response.ok) throw new Error('Live traffic unavailable');
        return response.json();
      }),
    ]).then(([statsResult, weatherResult, trafficResult]) => {
      if (cancelled) return;
      if (statsResult.status === 'fulfilled') setDashboard(statsResult.value);
      if (weatherResult.status === 'fulfilled') setWeather(weatherResult.value);
      if (trafficResult.status === 'fulfilled') setTraffic(trafficResult.value);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const overview = dashboard?.overview ?? fallbackOverview;
  const dataset = overview.dataset ?? fallbackOverview.dataset;
  const continents = dashboard?.continents ?? [];
  const countries = dashboard?.countries ?? [];
  const airlines = dashboard?.airlines ?? [];
  const topAirports = dashboard?.topAirports ?? [];
  const topRoutes = dashboard?.topRoutes ?? [];
  const connectivity = dashboard?.connectivity ?? {};
  const hubs = weather?.hubs ?? [];
  const trafficAreas = traffic?.areas ?? [];

  const heroStats = useMemo(
    () => [
      { label: 'Aviation records', value: overview.totalRecords },
      { label: 'Airports', value: dataset.airports },
      { label: 'Routes', value: dataset.routes },
      { label: 'Countries', value: dataset.countries },
    ],
    [dataset, overview.totalRecords],
  );

  return (
    <div className="dashboard-page">
      <header className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <p className="dashboard-eyebrow"><Sparkles size={16} /> Manidina Aviation</p>
          <h1>Aviation information, enriched and centralized.</h1>
          <p>
            Explore airports, routes, airlines, runways, frequencies, navigation aids,
            waypoints and aircraft across {formatNumber(dataset.countries)} countries and {formatNumber(overview.continents)} continents.
            Manidina Aviation centralizes AIPs, NOTAM, airports, routes, airlines, airspaces, live weather and live traffic, enriched from Kaggle files, OurAirports, OpenFlights and OpenAIP.
          </p>
          <div className="dashboard-hero-actions">
            <Link className="dashboard-primary-action" to="/">
              Explore the map <ArrowRight size={18} />
            </Link>
            <Link className="dashboard-secondary-action" to="/explorer">
              <Search size={18} /> View the data
            </Link>
          </div>
        </div>
        <div className="dashboard-hero-panel" aria-label="Dataset highlights">
          {heroStats.map((stat) => (
            <div key={stat.label}>
              <strong>{formatNumber(stat.value)}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
          <p>{loading ? 'Refreshing live statistics…' : 'Statistics loaded from the Manidina Aviation dataset.'}</p>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><CloudSun size={16} /> Live aviation weather</p>
              <h2>Conditions at major hubs</h2>
            </div>
            <span>Source: NOAA Aviation Weather Center</span>
          </div>
          {hubs.length > 0 ? (
            <div className="weather-grid">
              {hubs.map((hub: AnyRecord) => (
                <article className="weather-card" key={hub.icao}>
                  <div className="weather-card-top">
                    <div>
                      <strong>{hub.city}</strong>
                      <span>{hub.airport}</span>
                    </div>
                    <b>{hub.iata}</b>
                  </div>
                  <div className="weather-main">
                    <strong>{hub.temperatureC ?? '–'}°C</strong>
                    <span className={`flight-category category-${String(hub.flightCategory ?? 'unknown').toLowerCase()}`}>
                      {hub.flightCategory ?? 'No category'}
                    </span>
                  </div>
                  <p><Wind size={15} /> Wind {hub.windDirection ?? '–'}° at {hub.windSpeedKt ?? '–'} kt</p>
                  <p>Visibility {hub.visibility ?? '–'} · QNH {hub.altimeterHpa ?? '–'} hPa</p>
                  <code>{hub.rawMetar ?? 'METAR unavailable'}</code>
                  {hub.rawTaf && (
                    <details className="weather-taf">
                      <summary>TAF forecast</summary>
                      <code>{hub.rawTaf}</code>
                    </details>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">Live weather is temporarily unavailable. The dataset below remains available.</div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Plane size={16} /> Live ADS-B traffic</p>
              <h2>Aircraft around major areas</h2>
            </div>
            <span>Source: adsb.lol · 250 NM radius · no API key</span>
          </div>
          {trafficAreas.length > 0 ? (
            <div className="traffic-grid">
              {trafficAreas.map((area: AnyRecord) => (
                <article className="traffic-card" key={area.code}>
                  <div className="traffic-card-top">
                    <div>
                      <strong>{area.label}</strong>
                      <span>Live aircraft detected</span>
                    </div>
                    <b>{formatNumber(area.total)}</b>
                  </div>
                  <div className="traffic-flights">
                    {(area.flights ?? []).map((flight: AnyRecord, index: number) => (
                      <div key={`${area.code}-${flight.callsign || flight.registration || index}`}>
                        <strong>{flight.callsign || flight.registration || 'Unknown flight'}</strong>
                        <span>{flight.aircraftType || 'Aircraft'} · {formatNumber(flight.altitudeFt)} ft · {formatNumber(flight.groundSpeedKt)} kt</span>
                      </div>
                    ))}
                    {(area.flights ?? []).length === 0 && <p>No aircraft detected in this area right now.</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="dashboard-empty">Live traffic is temporarily unavailable.</div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Navigation size={16} /> OpenAIP Madagascar</p>
              <h2>Airspaces and aeronautical data</h2>
            </div>
            <span>Source: OpenAIP · verified 5 December 2026</span>
          </div>
          <div className="dataset-grid">
            <article className="dataset-card"><strong>59</strong><span>Airspaces</span></article>
            <article className="dataset-card"><strong>62</strong><span>Airports</span></article>
            <article className="dataset-card"><strong>22</strong><span>Navigation aids</span></article>
            <article className="dataset-card"><strong>1</strong><span>Obstacle</span></article>
          </div>
          <div className="dashboard-rank-list" style={{ marginTop: 18 }}>
            {[
              'CTR ANTANANARIVO/IVATO',
              'CTR MAHAJANGA',
              'CTR NOSY-BE',
              'CTR TOAMASINA',
              'TMA ANTANANARIVO 1',
              'TMA MAHAJANGA 1',
              'TMA TOAMASINA 1',
              'FIANARANTSOA FIZ',
            ].map((name, index) => (
              <div key={name}>
                <span>{index + 1}</span>
                <div><strong>{name}</strong><small>Madagascar airspace from OpenAIP</small></div>
                <b>MG</b>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Sparkles size={16} /> Airline reputation Madagascar</p>
              <h2>Passenger signals, grouped by airline and flight</h2>
            </div>
            <span>Prototype sample · checked 5 December 2026 · not a statistical ranking</span>
          </div>
          <div className="dataset-grid">
            <article className="dataset-card"><strong>2.5/5</strong><span>Air Madagascar · 444 Tripadvisor reviews</span></article>
            <article className="dataset-card"><strong>MD325</strong><span>Nosy Be to Antananarivo delay signal · 7 Nov 2026</span></article>
            <article className="dataset-card"><strong>60+</strong><span>Air Austral passengers reported blocked in Toamasina · Nov 2026</span></article>
            <article className="dataset-card"><strong>4</strong><span>Airlines in this first Madagascar sample</span></article>
          </div>
          <div className="dashboard-rank-list" style={{ marginTop: 18 }}>
            {[
              ['Air Madagascar', 'Delay, no information, price and baggage themes. Company reported 80 percent on time in 2025, passenger reviews remain much more negative.', 'Mixed facts'],
              ['Air Austral / EWA Air', 'Toamasina to Reunion cancellations and poor communication dominated the November 2026 social sample.', 'Negative signal'],
              ['Ethiopian Airlines', 'One detailed Madagascar trip complaint about denied boarding and late communication. Single signal, needs corroboration.', 'Watch'],
              ['Kenya Airways', 'Recent global reviews focus on baggage, delays and refunds. Madagascar specific volume is still too small.', 'Low sample'],
            ].map(([name, text, badge], index) => (
              <div key={name}>
                <span>{index + 1}</span>
                <div><strong>{name}</strong><small>{text}</small></div>
                <b>{badge}</b>
              </div>
            ))}
          </div>
          <p className="dashboard-note">
            Method: group public reviews and social posts by airline, route, flight number and period, classify delay, cancellation, baggage, service and refund themes, then cross check with observed flight status, weather and NOTAM. Scores are shown only with sample size and confidence.
          </p>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Sparkles size={16} /> Airline response space</p>
              <h2>Passenger signals, facts, and the official reply</h2>
            </div>
            <span>Prototype · verified accounts only · history cannot be erased</span>
          </div>
          <div className="dashboard-rank-list">
            {[
              ['MD325 · Nosy Be to Antananarivo', 'Passenger signal: delay notice shared on 7 Nov 2026. Facts to attach: observed status, METAR and TAF, NOTAM and AIP restrictions. Airline reply: awaiting response.', 'Awaiting reply'],
              ['Air Austral · Toamasina to Reunion', 'Passenger signal: about 60 passengers reported blocked for more than 24 hours in Nov 2026. Facts to attach: cancellations, weather, airport status and rebooking measures. Airline reply: awaiting response.', 'Awaiting reply'],
              ['How replies work', 'Verified airline and airport accounts can explain the cause, weather or technical context, passenger care measures and resolution. Replies are timestamped and shown beside the facts.', 'Trust layer'],
            ].map(([name, text, badge], index) => (
              <div key={name}>
                <span>{index + 1}</span>
                <div><strong>{name}</strong><small>{text}</small></div>
                <b>{badge}</b>
              </div>
            ))}
          </div>
          <p className="dashboard-note">
            Status flow: passenger signal, facts attached, awaiting reply, explained, resolved or contested. The goal is not to accuse. The goal is a public timeline where passengers, airlines and airports speak beside verified aviation data.
          </p>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Database size={16} /> Complete inventory</p>
              <h2>Every dataset, in one place</h2>
            </div>
            <span>{formatNumber(overview.totalRecords)} total records</span>
          </div>
          <div className="dataset-grid">
            {datasetLabels.map(([key, label]) => (
              <article className="dataset-card" key={key}>
                <strong>{formatNumber(dataset[key])}</strong>
                <span>{label}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-two-columns">
          <article className="dashboard-card">
            <p className="dashboard-kicker"><Plane size={16} /> Airport profile</p>
            <h2>Airports by type</h2>
            <BarList items={overview.airportTypes ?? []} valueKey="count" labelKey="type" />
            <p className="dashboard-note">
              {formatNumber(overview.airports?.scheduled)} airports have scheduled service.
            </p>
          </article>

          <article className="dashboard-card">
            <p className="dashboard-kicker"><Globe2 size={16} /> Global coverage</p>
            <h2>Airports by continent</h2>
            {continents.length > 0 ? (
              <BarList items={continents} valueKey="airports" labelKey="name" />
            ) : (
              <div className="dashboard-empty">Continent statistics are loading.</div>
            )}
          </article>
        </section>

        <section className="dashboard-two-columns">
          <article className="dashboard-card">
            <p className="dashboard-kicker"><Navigation size={16} /> Connectivity</p>
            <h2>Most connected airports</h2>
            <div className="dashboard-rank-list">
              {topAirports.map((airport: AnyRecord) => (
                <div key={airport.id}>
                  <span>{airport.rank}</span>
                  <div>
                    <strong>{airport.iataCode || airport.ident} · {airport.name}</strong>
                    <small>{airport.municipality || 'Unknown city'}, {airport.country}</small>
                  </div>
                  <b>{formatNumber(airport.totalRoutes)} routes</b>
                </div>
              ))}
              {topAirports.length === 0 && <div className="dashboard-empty">Airport rankings are loading.</div>}
            </div>
          </article>

          <article className="dashboard-card">
            <p className="dashboard-kicker"><BarChart3 size={16} /> Airlines</p>
            <h2>Largest route networks</h2>
            <div className="dashboard-rank-list">
              {airlines.map((airline: AnyRecord, index: number) => (
                <div key={airline.id}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{airline.name}</strong>
                    <small>{airline.iataCode || airline.icaoCode || 'No code'} · {airline.country || 'Unknown country'}</small>
                  </div>
                  <b>{formatNumber(airline.routes)} routes</b>
                </div>
              ))}
              {airlines.length === 0 && <div className="dashboard-empty">Airline rankings are loading.</div>}
            </div>
          </article>
        </section>

        <section className="dashboard-two-columns">
          <article className="dashboard-card">
            <p className="dashboard-kicker"><Route size={16} /> Route network</p>
            <h2>Routes served by many airlines</h2>
            <div className="dashboard-rank-list">
              {topRoutes.map((route: AnyRecord) => (
                <div key={`${route.source?.ident}-${route.destination?.ident}`}>
                  <span>{route.rank}</span>
                  <div>
                    <strong>{route.source?.iataCode || route.source?.ident} → {route.destination?.iataCode || route.destination?.ident}</strong>
                    <small>{route.source?.name} to {route.destination?.name}</small>
                  </div>
                  <b>{formatNumber(route.airlineCount)} airlines</b>
                </div>
              ))}
              {topRoutes.length === 0 && <div className="dashboard-empty">Route rankings are loading.</div>}
            </div>
          </article>

          <article className="dashboard-card">
            <p className="dashboard-kicker"><Map size={16} /> Countries</p>
            <h2>Countries with the most airports</h2>
            <div className="dashboard-rank-list">
              {countries.map((country: AnyRecord, index: number) => (
                <div key={country.isoCode}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{country.name}</strong>
                    <small>{formatNumber(country.scheduledAirports)} with scheduled service · {formatNumber(country.airlines)} airlines</small>
                  </div>
                  <b>{formatNumber(country.airports)} airports</b>
                </div>
              ))}
              {countries.length === 0 && <div className="dashboard-empty">Country rankings are loading.</div>}
            </div>
          </article>
        </section>

        <section className="dashboard-section dashboard-connectivity">
          <div>
            <p className="dashboard-kicker"><RadioTower size={16} /> Network shape</p>
            <h2>How connected is the dataset?</h2>
            <p>
              Most recorded airfields are small or private, while a compact group of hubs carries the route network.
              This contrast is exactly what makes the global aviation map interesting.
            </p>
          </div>
          <div className="connectivity-grid">
            <div><strong>{formatNumber(connectivity.isolatedAirports)}</strong><span>airports without routes</span></div>
            <div><strong>{formatNumber(connectivity.connectivityDistribution?.low)}</strong><span>with 1 to 10 routes</span></div>
            <div><strong>{formatNumber(connectivity.connectivityDistribution?.medium)}</strong><span>with 11 to 50 routes</span></div>
            <div><strong>{formatNumber(connectivity.connectivityDistribution?.high)}</strong><span>with more than 50 routes</span></div>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <div>
              <p className="dashboard-kicker"><Database size={16} /> Data sources</p>
              <h2>What powers Manidina Aviation, and what comes next</h2>
            </div>
          </div>
          <div className="source-grid">
            {dataSources.map((source) => (
              <article className="source-card" key={source.name}>
                <span>{source.status}</span>
                <h3>{source.name}</h3>
                <p>{source.text}</p>
                <a href={source.href} target="_blank" rel="noreferrer">View source <ArrowRight size={15} /></a>
              </article>
            ))}
          </div>
        </section>

        <footer className="dashboard-footer">
          <span>Built by Christian HERIMANANTSOA</span>
          <a href="https://www.linkedin.com/in/christian-manidina" target="_blank" rel="noreferrer">
            <Linkedin size={16} /> LinkedIn
          </a>
        </footer>
      </main>
    </div>
  );
}
