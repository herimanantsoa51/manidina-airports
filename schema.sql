-- ============================================================================
-- SCRIPT DE CRÉATION DU SCHÉMA AVIATION - VERSION FINALE CORRIGÉE
-- ============================================================================

-- Création des types ENUM (compatible toutes versions PostgreSQL)
DO $$ BEGIN
    CREATE TYPE continent_enum AS ENUM ('AF','AN','AS','EU','NA','OC','SA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE airport_type_enum AS ENUM (
        'large_airport','medium_airport','small_airport','heliport',
        'seaplane_base','balloonport','closed_airport','station','port'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE dst_enum AS ENUM ('E','A','S','O','Z','N','U');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE gender_enum AS ENUM ('Male','Female','Other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE flight_status_enum AS ENUM ('On Time','Delayed','Cancelled');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Suppression des commentaires existants
DO $$
DECLARE
    r RECORD;
    c RECORD;
BEGIN
    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public'
    LOOP
        EXECUTE format('COMMENT ON TABLE %I IS NULL', r.tablename);
        FOR c IN SELECT column_name FROM information_schema.columns 
                 WHERE table_schema = 'public' AND table_name = r.tablename
        LOOP
            EXECUTE format('COMMENT ON COLUMN %I.%I IS NULL', r.tablename, c.column_name);
        END LOOP;
    END LOOP;
END$$;

-- Suppression des index non-système (SANS CASCADE, avec meilleur filtre)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, indexname 
        FROM pg_indexes 
        WHERE schemaname='public' 
        AND indexname NOT IN (
            SELECT conname 
            FROM pg_constraint 
            WHERE contype IN ('p', 'u')
        )
    LOOP
        EXECUTE format('DROP INDEX IF EXISTS %I.%I', r.schemaname, r.indexname);
    END LOOP;
END$$;

-- Suppression des tables dans l'ordre inverse des dépendances
DROP TABLE IF EXISTS route_aircraft CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS passengers CASCADE;
DROP TABLE IF EXISTS aircraft CASCADE;
DROP TABLE IF EXISTS airlines CASCADE;
DROP TABLE IF EXISTS airport_comments CASCADE;
DROP TABLE IF EXISTS waypoints CASCADE;
DROP TABLE IF EXISTS navaids CASCADE;
DROP TABLE IF EXISTS airport_frequencies CASCADE;
DROP TABLE IF EXISTS runways CASCADE;
DROP TABLE IF EXISTS airports CASCADE;
DROP TABLE IF EXISTS regions CASCADE;
DROP TABLE IF EXISTS countries CASCADE;

-- ============================================================================
-- TABLE: countries
-- ============================================================================
CREATE TABLE countries (
    id SERIAL PRIMARY KEY,
    iso_code VARCHAR(2) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    continent continent_enum NOT NULL,
    wikipedia_link TEXT,
    keywords TEXT,
    dafif_code VARCHAR(2),
    CONSTRAINT chk_iso_code CHECK (iso_code ~ '^[A-Z]{2}$')
);

CREATE INDEX idx_countries_iso ON countries(iso_code);
CREATE INDEX idx_countries_continent ON countries(continent);

COMMENT ON TABLE countries IS 'Table de référence des pays et territoires selon ISO 3166-1';
COMMENT ON COLUMN countries.iso_code IS 'Code ISO 3166-1 alpha-2 du pays (ex: FR, US, GB)';
COMMENT ON COLUMN countries.name IS 'Nom complet du pays en anglais';
COMMENT ON COLUMN countries.continent IS 'Code du continent: AF=Afrique, AN=Antarctique, AS=Asie, EU=Europe, NA=Amérique du Nord, OC=Océanie, SA=Amérique du Sud';
COMMENT ON COLUMN countries.wikipedia_link IS 'Lien vers l''article Wikipedia du pays';
COMMENT ON COLUMN countries.keywords IS 'Mots-clés de recherche séparés par des virgules (noms alternatifs, traductions)';
COMMENT ON COLUMN countries.dafif_code IS 'Code DAFIF historique (obsolète, conservé pour compatibilité)';

-- ============================================================================
-- TABLE: regions
-- ============================================================================
CREATE TABLE regions(
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,  -- AJOUT DE UNIQUE ICI !!!
    local_code VARCHAR(10) NOT NULL,
    name VARCHAR(255) NOT NULL,
    continent continent_enum NOT NULL,
    iso_country VARCHAR(2) NOT NULL REFERENCES countries(iso_code) ON DELETE CASCADE,
    wikipedia_link TEXT,
    keywords TEXT
);  

CREATE INDEX idx_regions_code ON regions(code);
CREATE INDEX idx_regions_country ON regions(iso_country);

COMMENT ON TABLE regions IS 'Subdivisions administratives des pays (provinces, états, régions)';
COMMENT ON COLUMN regions.code IS 'Identifiant unique global: code pays + tiret + code local (ex: US-CA pour Californie)';
COMMENT ON COLUMN regions.local_code IS 'Code local de la subdivision selon ISO 3166-2 quand disponible';
COMMENT ON COLUMN regions.name IS 'Nom complet de la subdivision en anglais';
COMMENT ON COLUMN regions.continent IS 'Code du continent pour redondance et performance des requêtes';
COMMENT ON COLUMN regions.iso_country IS 'Référence au code ISO du pays parent';
COMMENT ON COLUMN regions.wikipedia_link IS 'Lien vers l''article Wikipedia de la région';
COMMENT ON COLUMN regions.keywords IS 'Noms alternatifs et traductions locales pour faciliter la recherche';

-- ============================================================================
-- TABLE: airports
-- ============================================================================
CREATE TABLE airports (
    id SERIAL PRIMARY KEY,
    ident VARCHAR(10) UNIQUE NOT NULL,
    iata_code VARCHAR(3),
    icao_code VARCHAR(4) UNIQUE,
    gps_code VARCHAR(10),
    local_code VARCHAR(10),
    openflights_id INTEGER UNIQUE,
    type airport_type_enum,
    name VARCHAR(255) NOT NULL,
    municipality VARCHAR(255),
    latitude_deg DECIMAL(12 ,8) NOT NULL,
    longitude_deg DECIMAL(12 ,8) NOT NULL,
    elevation_ft INTEGER,
    continent continent_enum NOT NULL,
    iso_country VARCHAR(2) NOT NULL REFERENCES countries(iso_code),
    iso_region VARCHAR(10) REFERENCES regions(code),
    scheduled_service BOOLEAN DEFAULT false,
    timezone_offset DECIMAL(4,2),
    dst dst_enum,
    tz_database VARCHAR (50),
    home_link TEXT,
    wikipedia_link TEXT,
    keywords TEXT,
    source VARCHAR(20) DEFAULT 'OurAirports',
    CONSTRAINT chk_latitude CHECK (latitude_deg BETWEEN -90 AND 90),
    CONSTRAINT chk_longitude CHECK (longitude_deg BETWEEN -180 AND 180)
);

CREATE INDEX idx_airports_ident ON airports(ident);
CREATE INDEX idx_airports_iata ON airports(iata_code) WHERE iata_code IS NOT NULL;
CREATE INDEX idx_airports_icao ON airports(icao_code) WHERE icao_code IS NOT NULL;
CREATE INDEX idx_airports_country ON airports(iso_country);
CREATE INDEX idx_airports_region ON airports(iso_region);
CREATE INDEX idx_airports_type ON airports(type);
CREATE INDEX idx_airports_location ON airports USING gist(point(longitude_deg, latitude_deg));
CREATE INDEX idx_airports_scheduled ON airports(scheduled_service) WHERE scheduled_service = true;

COMMENT ON TABLE airports IS 'Table principale des aéroports, héliports, ports et gares - Fusion OurAirports et OpenFlights';
COMMENT ON COLUMN airports.id IS 'Identifiant unique interne PostgreSQL (clé primaire auto-incrémentée)';
COMMENT ON COLUMN airports.ident IS 'Identifiant texte principal (priorité au code ICAO si disponible, sinon code local ou généré)';
COMMENT ON COLUMN airports.iata_code IS 'Code IATA 3 lettres (ex: CDG, JFK, LHR) - ATTENTION: Peut avoir des duplicatas entre différents aéroports (surtout petits aéroports avec codes locaux)';
COMMENT ON COLUMN airports.icao_code IS 'Code ICAO 4 lettres (ex: LFPG, KJFK, EGLL) - standard international, TOUJOURS UNIQUE dans le monde';
COMMENT ON COLUMN airports.gps_code IS 'Code utilisé dans les bases GPS aviation (généralement identique à ICAO)';
COMMENT ON COLUMN airports.local_code IS 'Code local du pays (ex: codes FAA aux USA)';
COMMENT ON COLUMN airports.openflights_id IS 'ID OpenFlights original pour traçabilité et fusion des données';
COMMENT ON COLUMN airports.type IS 'Type d''installation: large/medium/small_airport, heliport, seaplane_base, balloonport, closed_airport, station (train), port (ferry)';
COMMENT ON COLUMN airports.name IS 'Nom officiel complet incluant le type (ex: "Paris Charles de Gaulle Airport")';
COMMENT ON COLUMN airports.municipality IS 'Ville ou commune principale desservie (peut différer de la localisation physique)';
COMMENT ON COLUMN airports.latitude_deg IS 'Latitude en degrés décimaux (positif=Nord, négatif=Sud, précision 8 décimales ≈ 1mm)';
COMMENT ON COLUMN airports.longitude_deg IS 'Longitude en degrés décimaux (positif=Est, négatif=Ouest, précision 8 décimales)';
COMMENT ON COLUMN airports.elevation_ft IS 'Altitude au-dessus du niveau de la mer en pieds (MSL - Mean Sea Level)';
COMMENT ON COLUMN airports.continent IS 'Code du continent pour filtrage rapide';
COMMENT ON COLUMN airports.iso_country IS 'Code ISO du pays (foreign key vers countries)';
COMMENT ON COLUMN airports.iso_region IS 'Code de la région administrative (foreign key vers regions)';
COMMENT ON COLUMN airports.scheduled_service IS 'TRUE si l''aéroport a des vols commerciaux réguliers';
COMMENT ON COLUMN airports.timezone_offset IS 'Décalage horaire par rapport à UTC en heures (ex: 5.5 pour l''Inde)';
COMMENT ON COLUMN airports.dst IS 'Type de gestion heure d''été: E=Europe, A=USA/Canada, S=Amérique Sud, O=Australie, Z=Nouvelle-Zélande, N=Aucun, U=Inconnu';
COMMENT ON COLUMN airports.tz_database IS 'Nom du fuseau dans la base tz/Olson (ex: "Europe/Paris", "America/New_York")';
COMMENT ON COLUMN airports.home_link IS 'URL du site web officiel de l''aéroport';
COMMENT ON COLUMN airports.wikipedia_link IS 'Lien vers l''article Wikipedia de l''aéroport';
COMMENT ON COLUMN airports.keywords IS 'Mots-clés pour recherche: anciens noms, codes obsolètes, noms en langues locales, destinations touristiques';
COMMENT ON COLUMN airports.source IS 'Source des données: OurAirports, OpenFlights/Legacy, ou User (contribution non vérifiée)';

-- ============================================================================
-- TABLE: runways
-- ============================================================================
CREATE TABLE runways (
    id SERIAL PRIMARY KEY,
    airport_ref INTEGER NOT NULL REFERENCES airports(id) ON DELETE CASCADE,
    airport_ident VARCHAR(10) NOT NULL REFERENCES airports(ident) ON DELETE CASCADE,
    length_ft INTEGER,
    width_ft INTEGER,
    surface VARCHAR(50),
    lighted BOOLEAN DEFAULT false,
    closed BOOLEAN DEFAULT false,
    le_ident VARCHAR(10),
    le_latitude_deg DECIMAL(12, 8),
    le_longitude_deg DECIMAL(12, 8),
    le_elevation_ft INTEGER,
    le_heading_degt DECIMAL(5, 2),
    le_displaced_threshold_ft INTEGER,
    he_ident VARCHAR(10),
    he_latitude_deg DECIMAL(12, 8),
    he_longitude_deg DECIMAL(12, 8),
    he_elevation_ft INTEGER,
    he_heading_degt DECIMAL(5, 2),
    he_displaced_threshold_ft INTEGER
);

CREATE INDEX idx_runways_airport ON runways(airport_ref);
CREATE INDEX idx_runways_ident ON runways(airport_ident);
CREATE INDEX idx_runways_surface ON runways(surface);
CREATE INDEX idx_runways_closed ON runways(closed) WHERE closed = false;

COMMENT ON TABLE runways IS 'Pistes d''atterrissage, surfaces pour hélicoptères et hydravions';
COMMENT ON COLUMN runways.id IS 'Identifiant unique de la piste';
COMMENT ON COLUMN runways.airport_ref IS 'Référence à airports(id) - clé étrangère numérique';
COMMENT ON COLUMN runways.airport_ident IS 'Référence à airports(ident) - clé étrangère textuelle pour compatibilité';
COMMENT ON COLUMN runways.length_ft IS 'Longueur totale de la surface en pieds (incluant zones de dépassement)';
COMMENT ON COLUMN runways.width_ft IS 'Largeur de la surface en pieds';
COMMENT ON COLUMN runways.surface IS 'Type de revêtement: ASP=asphalte, CON=béton, GRS=herbe, GRE=gravier, TURF=gazon, WATER=eau, UNK=inconnu, etc.';
COMMENT ON COLUMN runways.lighted IS 'TRUE si la piste est éclairée pour opérations de nuit';
COMMENT ON COLUMN runways.closed IS 'TRUE si la piste est actuellement fermée/hors service';
COMMENT ON COLUMN runways.le_ident IS 'Identifiant de l''extrémité basse (Low End - numéro le plus petit, ex: 09L)';
COMMENT ON COLUMN runways.le_latitude_deg IS 'Latitude du centre de l''extrémité basse';
COMMENT ON COLUMN runways.le_longitude_deg IS 'Longitude du centre de l''extrémité basse';
COMMENT ON COLUMN runways.le_elevation_ft IS 'Altitude MSL de l''extrémité basse en pieds';
COMMENT ON COLUMN runways.le_heading_degt IS 'Cap vrai (True heading) de l''extrémité basse en degrés (0-359)';
COMMENT ON COLUMN runways.le_displaced_threshold_ft IS 'Longueur du seuil décalé côté basse en pieds (zone non utilisable pour atterrissage)';
COMMENT ON COLUMN runways.he_ident IS 'Identifiant de l''extrémité haute (High End - numéro le plus grand, ex: 27R)';
COMMENT ON COLUMN runways.he_latitude_deg IS 'Latitude du centre de l''extrémité haute';
COMMENT ON COLUMN runways.he_longitude_deg IS 'Longitude du centre de l''extrémité haute';
COMMENT ON COLUMN runways.he_elevation_ft IS 'Altitude MSL de l''extrémité haute en pieds';
COMMENT ON COLUMN runways.he_heading_degt IS 'Cap vrai de l''extrémité haute en degrés (opposé au LE ± 180°)';
COMMENT ON COLUMN runways.he_displaced_threshold_ft IS 'Longueur du seuil décalé côté haute en pieds';

-- ============================================================================
-- TABLE: airport_frequencies
-- ============================================================================
CREATE TABLE airport_frequencies (
    id SERIAL PRIMARY KEY,
    airport_ref INTEGER NOT NULL REFERENCES airports(id) ON DELETE CASCADE,
    airport_ident VARCHAR(10) NOT NULL REFERENCES airports(ident) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL,
    description VARCHAR(255),
    frequency_mhz DECIMAL(7, 3) NOT NULL,
    CONSTRAINT chk_frequency CHECK (frequency_mhz BETWEEN 0 AND 999.999)
);

CREATE INDEX idx_frequencies_airport ON airport_frequencies(airport_ref);
CREATE INDEX idx_frequencies_ident ON airport_frequencies(airport_ident);
CREATE INDEX idx_frequencies_type ON airport_frequencies(type);

COMMENT ON TABLE airport_frequencies IS 'Fréquences radio pour communications vocales aéroportuaires';
COMMENT ON COLUMN airport_frequencies.id IS 'Identifiant unique de la fréquence';
COMMENT ON COLUMN airport_frequencies.airport_ref IS 'Référence à airports(id)';
COMMENT ON COLUMN airport_frequencies.airport_ident IS 'Référence à airports(ident) pour compatibilité';
COMMENT ON COLUMN airport_frequencies.type IS 'Type de service radio: TWR=tour, GND=sol, ATIS=météo auto, APP=approche, DEP=départ, CTAF/ATF=fréquence commune, UNICOM=station sol, etc.';
COMMENT ON COLUMN airport_frequencies.description IS 'Description complète telle qu''utilisée dans les communications (ex: "Paris Charles de Gaulle Tower")';
COMMENT ON COLUMN airport_frequencies.frequency_mhz IS 'Fréquence radio en mégahertz (généralement VHF: 118-137 MHz pour aviation civile)';

-- ============================================================================
-- TABLE: navaids
-- ============================================================================
CREATE TABLE navaids (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255),
    ident VARCHAR(10) NOT NULL,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('DME', 'NDB', 'NDB-DME', 'TACAN', 'VOR', 'VOR-DME', 'VORTAC')),
    frequency_khz INTEGER,
    dme_frequency_khz INTEGER,
    dme_channel VARCHAR(10),
    latitude_deg DECIMAL(12, 8) NOT NULL,
    longitude_deg DECIMAL(12, 8) NOT NULL,
    elevation_ft INTEGER,
    iso_country VARCHAR(2) NOT NULL REFERENCES countries(iso_code),
    dme_latitude_deg DECIMAL(12, 8),
    dme_longitude_deg DECIMAL(12, 8),
    dme_elevation_ft INTEGER,
    slaved_variation_deg DECIMAL(6, 3),
    magnetic_variation_deg DECIMAL(6, 3),
    usage_type VARCHAR(10) CHECK (usage_type IN ('HI', 'LO', 'BOTH', 'TERM', 'RNAV')),
    power VARCHAR(10) CHECK (power IN ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN')),
    associated_airport VARCHAR(10) REFERENCES airports(ident) ON DELETE SET NULL
);

COMMENT ON TABLE navaids IS 'NAVAIDS = Aides à la Navigation Radio. Balises au sol qui émettent des signaux radio pour guider les avions';
COMMENT ON COLUMN navaids.id IS 'Numéro d''identification unique de la balise';
COMMENT ON COLUMN navaids.filename IS 'Nom de fichier unique créé à partir du nom de la balise + pays';
COMMENT ON COLUMN navaids.ident IS 'Code court de 1 à 3 lettres que la balise transmet';
COMMENT ON COLUMN navaids.name IS 'Nom complet en langage courant de la balise';
COMMENT ON COLUMN navaids.type IS 'Type d''équipement: VOR, NDB, DME, VOR-DME, TACAN, VORTAC, NDB-DME';
COMMENT ON COLUMN navaids.frequency_khz IS 'Fréquence radio de la balise en kilohertz';
COMMENT ON COLUMN navaids.latitude_deg IS 'Position Nord-Sud de l''antenne en degrés décimaux';
COMMENT ON COLUMN navaids.longitude_deg IS 'Position Est-Ouest de l''antenne en degrés décimaux';
COMMENT ON COLUMN navaids.elevation_ft IS 'Altitude de l''antenne au-dessus du niveau de la mer en pieds';
COMMENT ON COLUMN navaids.iso_country IS 'Code à 2 lettres du pays qui exploite cette balise';
COMMENT ON COLUMN navaids.associated_airport IS 'Code ICAO/ident de l''aéroport principal desservi';

-- ============================================================================
-- TABLE: waypoints
-- ============================================================================
CREATE TABLE waypoints (
    id SERIAL PRIMARY KEY,
    country_code VARCHAR(2) NOT NULL REFERENCES countries(iso_code),
    country_name VARCHAR(255) NOT NULL,
    ident VARCHAR(10) NOT NULL,
    latitude DECIMAL(12, 8) NOT NULL,
    longitude DECIMAL(12, 8) NOT NULL,
    CONSTRAINT uk_waypoint_country_ident UNIQUE (country_code, ident)
);

CREATE INDEX idx_waypoints_country ON waypoints(country_code);
CREATE INDEX idx_waypoints_ident ON waypoints(ident);
CREATE INDEX idx_waypoints_location ON waypoints USING gist(point(longitude, latitude));

COMMENT ON TABLE waypoints IS 'Points de cheminement pour navigation aérienne (intersections de routes aériennes)';
COMMENT ON COLUMN waypoints.country_code IS 'Code ISO du pays où le waypoint est enregistré';
COMMENT ON COLUMN waypoints.country_name IS 'Nom du pays (dénormalisé pour performance)';
COMMENT ON COLUMN waypoints.ident IS 'Identifiant du waypoint (généralement 5 caractères alphanumériques)';
COMMENT ON COLUMN waypoints.latitude IS 'Latitude exacte du point de cheminement';
COMMENT ON COLUMN waypoints.longitude IS 'Longitude exacte du point de cheminement';

-- ============================================================================
-- TABLE: airport_comments
-- ============================================================================
CREATE TABLE airport_comments (
    id SERIAL PRIMARY KEY,
    thread_ref INTEGER,
    airport_ref INTEGER NOT NULL REFERENCES airports(id) ON DELETE CASCADE,
    airport_ident VARCHAR(10) NOT NULL REFERENCES airports(ident) ON DELETE CASCADE,
    date TIMESTAMP NOT NULL,
    member_nickname VARCHAR(100),
    subject VARCHAR(500),
    body TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_comments_airport ON airport_comments(airport_ref);
CREATE INDEX idx_comments_date ON airport_comments(date DESC);

COMMENT ON TABLE airport_comments IS 'Commentaires et notes des utilisateurs sur les aéroports';
COMMENT ON COLUMN airport_comments.id IS 'Identifiant unique du commentaire';
COMMENT ON COLUMN airport_comments.thread_ref IS 'Référence au fil de discussion si commentaire groupé';
COMMENT ON COLUMN airport_comments.airport_ref IS 'Référence à airports(id)';
COMMENT ON COLUMN airport_comments.airport_ident IS 'Code ICAO/ident de l''aéroport commenté';
COMMENT ON COLUMN airport_comments.date IS 'Date et heure de publication du commentaire';
COMMENT ON COLUMN airport_comments.member_nickname IS 'Pseudonyme de l''auteur du commentaire';
COMMENT ON COLUMN airport_comments.subject IS 'Sujet/titre du commentaire';
COMMENT ON COLUMN airport_comments.body IS 'Contenu complet du commentaire';
COMMENT ON COLUMN airport_comments.created_at IS 'Timestamp de création dans la base de données';

-- ============================================================================
-- TABLE: airlines
-- ============================================================================
CREATE TABLE airlines (
    id SERIAL PRIMARY KEY,
    openflights_id INTEGER UNIQUE,
    name VARCHAR(255) NOT NULL,
    alias VARCHAR(255),
    iata_code VARCHAR(2), 
    icao_code VARCHAR(3) UNIQUE, 
    callsign VARCHAR(100),
    country VARCHAR(2) REFERENCES countries(iso_code),
    active BOOLEAN DEFAULT true
);

COMMENT ON TABLE airlines IS 'Compagnies aériennes et opérateurs';
COMMENT ON COLUMN airlines.id IS 'Identifiant unique interne';
COMMENT ON COLUMN airlines.openflights_id IS 'ID OpenFlights original';
COMMENT ON COLUMN airlines.name IS 'Nom officiel complet de la compagnie';
COMMENT ON COLUMN airlines.alias IS 'Nom commun ou abréviation';
COMMENT ON COLUMN airlines.iata_code IS 'Code IATA 2 lettres';
COMMENT ON COLUMN airlines.icao_code IS 'Code ICAO 3 lettres - UNIQUE';
COMMENT ON COLUMN airlines.callsign IS 'Indicatif radio';
COMMENT ON COLUMN airlines.country IS 'Code ISO du pays d''enregistrement';
COMMENT ON COLUMN airlines.active IS 'TRUE si actuellement en activité';

-- ============================================================================
-- TABLE: aircraft
-- ============================================================================
CREATE TABLE aircraft (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    iata_code VARCHAR(3) UNIQUE,
    icao_code VARCHAR(4) UNIQUE
);

CREATE INDEX idx_aircraft_iata ON aircraft(iata_code);
CREATE INDEX idx_aircraft_icao ON aircraft(icao_code);

COMMENT ON TABLE aircraft IS 'Types et modèles d''avions';
COMMENT ON COLUMN aircraft.id IS 'Identifiant unique du type d''avion';
COMMENT ON COLUMN aircraft.name IS 'Nom complet du modèle';
COMMENT ON COLUMN aircraft.iata_code IS 'Code IATA 3 caractères';
COMMENT ON COLUMN aircraft.icao_code IS 'Code ICAO 4 caractères';

-- ============================================================================
-- TABLE: routes
-- ============================================================================
CREATE TABLE routes (
    id SERIAL PRIMARY KEY,
    airline_code VARCHAR(3) NOT NULL,
    airline_id INTEGER REFERENCES airlines(id) ON DELETE CASCADE,
    source_airport_code VARCHAR(4) NOT NULL,
    source_airport_id INTEGER NOT NULL REFERENCES airports(id) ON DELETE CASCADE,
    destination_airport_code VARCHAR(4) NOT NULL,
    destination_airport_id INTEGER NOT NULL REFERENCES airports(id) ON DELETE CASCADE,
    codeshare BOOLEAN DEFAULT false,
    stops INTEGER DEFAULT 0 CHECK (stops >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_different_airports CHECK (source_airport_id != destination_airport_id)
);

CREATE INDEX idx_routes_airline ON routes(airline_id);
CREATE INDEX idx_routes_source ON routes(source_airport_id);
CREATE INDEX idx_routes_destination ON routes(destination_airport_id);
CREATE INDEX idx_routes_codes ON routes(airline_code, source_airport_code, destination_airport_code);
CREATE INDEX idx_routes_stops ON routes(stops);

COMMENT ON TABLE routes IS 'Routes commerciales entre aéroports';
COMMENT ON COLUMN routes.id IS 'Identifiant unique de la route';
COMMENT ON COLUMN routes.airline_code IS 'Code IATA ou ICAO de la compagnie';
COMMENT ON COLUMN routes.airline_id IS 'Référence à airlines(id)';
COMMENT ON COLUMN routes.source_airport_code IS 'Code de l''aéroport de départ';
COMMENT ON COLUMN routes.source_airport_id IS 'Référence à airports(id) départ';
COMMENT ON COLUMN routes.destination_airport_code IS 'Code de l''aéroport d''arrivée';
COMMENT ON COLUMN routes.destination_airport_id IS 'Référence à airports(id) arrivée';
COMMENT ON COLUMN routes.codeshare IS 'TRUE si partage de code';
COMMENT ON COLUMN routes.stops IS 'Nombre d''escales (0=direct)';
COMMENT ON COLUMN routes.created_at IS 'Date d''insertion';

-- ============================================================================
-- TABLE: route_aircraft
-- ============================================================================
CREATE TABLE route_aircraft (
    route_id INTEGER NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    aircraft_id INTEGER NOT NULL REFERENCES aircraft(id) ON DELETE CASCADE,
    PRIMARY KEY (route_id, aircraft_id)
);

CREATE INDEX idx_route_aircraft_route ON route_aircraft(route_id);
CREATE INDEX idx_route_aircraft_aircraft ON route_aircraft(aircraft_id);

COMMENT ON TABLE route_aircraft IS 'Liaison many-to-many entre routes et avions';
COMMENT ON COLUMN route_aircraft.route_id IS 'Référence à routes(id)';
COMMENT ON COLUMN route_aircraft.aircraft_id IS 'Référence à aircraft(id)';
