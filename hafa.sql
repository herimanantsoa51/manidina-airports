-- ============================================================================
-- IMPORT DES TABLES SIMPLES (sans traitement complexe)
-- ============================================================================

-- 1. COUNTRIES (OurAirports)
\COPY countries(id, code, name, continent, wikipedia_link, keywords) 
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/countries.csv' 
DELIMITER ',' CSV HEADER QUOTE '"';

-- 2. REGIONS (OurAirports)
\COPY regions(id, code, local_code, name, continent, iso_country, wikipedia_link, keywords)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/regions.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- 3. AIRPORTS (OurAirports - colonnes existantes seulement)
\COPY airports(
    id, ident, type, name, latitude_deg, longitude_deg, elevation_ft,
    continent, iso_country, iso_region, municipality, scheduled_service,
    gps_code, icao_code, iata_code, local_code, home_link, wikipedia_link, keywords
)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/airports.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- Mise à jour du champ scheduled_service (texte -> boolean)
UPDATE airports SET scheduled_service = (scheduled_service::text = 'yes');

-- 4. RUNWAYS (OurAirports)
\COPY runways(
    id, airport_ref, airport_ident, length_ft, width_ft, surface, lighted, closed,
    le_ident, le_latitude_deg, le_longitude_deg, le_elevation_ft, le_heading_degt, le_displaced_threshold_ft,
    he_ident, he_latitude_deg, he_longitude_deg, he_elevation_ft, he_heading_degt, he_displaced_threshold_ft
)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/runways.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- 5. AIRPORT_FREQUENCIES (OurAirports)
\COPY airport_frequencies(id, airport_ref, airport_ident, type, description, frequency_mhz)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/airport-frequencies.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- 6. NAVAIDS (OurAirports)
\COPY navaids(
    id, filename, ident, name, type, frequency_khz, latitude_deg, longitude_deg, elevation_ft,
    iso_country, dme_frequency_khz, dme_channel, dme_latitude_deg, dme_longitude_deg,
    dme_elevation_ft, slaved_variation_deg, magnetic_variation_deg, usage_type, power, associated_airport
)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/navaids.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- 7. AIRPORT_COMMENTS (OurAirports)
\COPY airport_comments(id, thread_ref, airport_ref, airport_ident, date, member_nickname, subject, body)
FROM '/home/christian/L2/database/aviation/datasetAviation/AirportWithRunway/airport-comments.csv'
DELIMITER ',' CSV HEADER QUOTE '"';

-- 8. AIRCRAFT (OpenFlights planes.dat)
\COPY aircraft(name, iata_code, icao_code)
FROM '/home/christian/L2/database/aviation/datasetAviation/RoutesWithPlanes/planes.dat'
DELIMITER ',' CSV HEADER QUOTE '"';

-- ============================================================================
-- VERIFICATION
-- ============================================================================
SELECT 'countries' as table_name, COUNT(*) as count FROM countries
UNION ALL
SELECT 'regions', COUNT(*) FROM regions
UNION ALL
SELECT 'airports', COUNT(*) FROM airports
UNION ALL
SELECT 'runways', COUNT(*) FROM runways
UNION ALL
SELECT 'airport_frequencies', COUNT(*) FROM airport_frequencies
UNION ALL
SELECT 'navaids', COUNT(*) FROM navaids
UNION ALL
SELECT 'airport_comments', COUNT(*) FROM airport_comments
UNION ALL
SELECT 'aircraft', COUNT(*) FROM aircraft;