--
-- PostgreSQL database dump
--

\restrict 0J8iBtL7fJp2hc7Yj67S5tMQBTOe6dC0rdKkbx0ZoU7wa0XWSSbAl8MJWh2w3Qn

-- Dumped from database version 18.1 (Ubuntu 18.1-1.pgdg24.04+2)
-- Dumped by pg_dump version 18.1 (Ubuntu 18.1-1.pgdg24.04+2)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: topology; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA topology;


ALTER SCHEMA topology OWNER TO postgres;

--
-- Name: SCHEMA topology; Type: COMMENT; Schema: -; Owner: postgres
--

COMMENT ON SCHEMA topology IS 'PostGIS Topology schema';


--
-- Name: postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;


--
-- Name: EXTENSION postgis; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis IS 'PostGIS geometry and geography spatial types and functions';


--
-- Name: postgis_topology; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis_topology WITH SCHEMA topology;


--
-- Name: EXTENSION postgis_topology; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgis_topology IS 'PostGIS topology spatial types and functions';


--
-- Name: airport_type_enum; Type: TYPE; Schema: public; Owner: world_aviation_user
--

CREATE TYPE public.airport_type_enum AS ENUM (
    'large_airport',
    'medium_airport',
    'small_airport',
    'heliport',
    'seaplane_base',
    'balloonport',
    'closed_airport',
    'station',
    'port',
    'closed'
);


ALTER TYPE public.airport_type_enum OWNER TO world_aviation_user;

--
-- Name: continent_enum; Type: TYPE; Schema: public; Owner: world_aviation_user
--

CREATE TYPE public.continent_enum AS ENUM (
    'AF',
    'AN',
    'AS',
    'EU',
    'NA',
    'OC',
    'SA',
    'XX'
);


ALTER TYPE public.continent_enum OWNER TO world_aviation_user;

--
-- Name: dst_enum; Type: TYPE; Schema: public; Owner: world_aviation_user
--

CREATE TYPE public.dst_enum AS ENUM (
    'E',
    'A',
    'S',
    'O',
    'Z',
    'N',
    'U'
);


ALTER TYPE public.dst_enum OWNER TO world_aviation_user;

--
-- Name: flight_status_enum; Type: TYPE; Schema: public; Owner: world_aviation_user
--

CREATE TYPE public.flight_status_enum AS ENUM (
    'On Time',
    'Delayed',
    'Cancelled'
);


ALTER TYPE public.flight_status_enum OWNER TO world_aviation_user;

--
-- Name: gender_enum; Type: TYPE; Schema: public; Owner: world_aviation_user
--

CREATE TYPE public.gender_enum AS ENUM (
    'Male',
    'Female',
    'Other'
);


ALTER TYPE public.gender_enum OWNER TO world_aviation_user;

--
-- Name: find_airport_id(character varying); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.find_airport_id(code character varying) RETURNS integer
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    airport_id INTEGER;
    clean_code VARCHAR;
BEGIN
    -- Nettoyer le code : supprimer espaces, mettre en majuscule
    clean_code := UPPER(TRIM(code));
    
    -- Si le code est vide ou NULL
    IF clean_code IS NULL OR clean_code = '' THEN
        RETURN NULL;
    END IF;
    
    -- Essayer d'abord avec IATA (3 lettres)
    IF LENGTH(clean_code) = 3 THEN
        SELECT id INTO airport_id 
        FROM airports 
        WHERE UPPER(TRIM(iata_code)) = clean_code
        LIMIT 1;
        
        IF airport_id IS NOT NULL THEN
            RETURN airport_id;
        END IF;
    END IF;
    
    -- Essayer avec ICAO (4 lettres)
    IF LENGTH(clean_code) = 4 THEN
        SELECT id INTO airport_id 
        FROM airports 
        WHERE UPPER(TRIM(icao_code)) = clean_code
        LIMIT 1;
        
        IF airport_id IS NOT NULL THEN
            RETURN airport_id;
        END IF;
    END IF;
    
    -- Essayer avec ident (dernier recours)
    SELECT id INTO airport_id 
    FROM airports 
    WHERE UPPER(TRIM(ident)) = clean_code
    LIMIT 1;
    
    RETURN airport_id;
END;
$$;


ALTER FUNCTION public.find_airport_id(code character varying) OWNER TO world_aviation_user;

--
-- Name: find_country_iso(character varying); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.find_country_iso(country_name character varying) RETURNS character varying
    LANGUAGE plpgsql
    AS $$
DECLARE
    iso_code VARCHAR(2);
BEGIN
    -- Essayer la correspondance exacte par nom
    SELECT c.iso_code INTO iso_code
    FROM countries c
    WHERE UPPER(c.name) = UPPER(country_name)
    LIMIT 1;
    
    IF iso_code IS NOT NULL THEN
        RETURN iso_code;
    END IF;
    
    -- Essayer la correspondance par code ISO (au cas où le champ contient déjà le code)
    IF LENGTH(country_name) = 2 THEN
        SELECT c.iso_code INTO iso_code
        FROM countries c
        WHERE UPPER(c.iso_code) = UPPER(country_name)
        LIMIT 1;
        
        IF iso_code IS NOT NULL THEN
            RETURN iso_code;
        END IF;
    END IF;
    
    -- Correspondance partielle par mots-clés
    SELECT c.iso_code INTO iso_code
    FROM countries c
    WHERE UPPER(c.keywords) LIKE '%' || UPPER(country_name) || '%'
    LIMIT 1;
    
    RETURN iso_code;
END;
$$;


ALTER FUNCTION public.find_country_iso(country_name character varying) OWNER TO world_aviation_user;

--
-- Name: haversine_distance(numeric, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.haversine_distance(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric) RETURNS numeric
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    cos_value DECIMAL;
BEGIN
    -- Si les coordonnées sont identiques, distance = 0
    IF lat1 = lat2 AND lon1 = lon2 THEN
        RETURN 0;
    END IF;
    
    -- Calculer le cosinus de l'angle
    cos_value := cos(radians(lat1)) * 
                 cos(radians(lat2)) * 
                 cos(radians(lon2) - radians(lon1)) + 
                 sin(radians(lat1)) * 
                 sin(radians(lat2));
    
    -- Limiter la valeur entre -1 et 1 pour éviter les erreurs d'arrondi
    cos_value := GREATEST(-1, LEAST(1, cos_value));
    
    -- Retourner la distance en km
    RETURN 6371 * acos(cos_value);
END;
$$;


ALTER FUNCTION public.haversine_distance(lat1 numeric, lon1 numeric, lat2 numeric, lon2 numeric) OWNER TO world_aviation_user;

--
-- Name: parse_coordinate(text); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.parse_coordinate(coord text) RETURNS numeric
    LANGUAGE plpgsql
    AS $_$
DECLARE
    result DECIMAL(15, 10);
BEGIN
    -- Si c'est déjà un format décimal valide
    IF coord ~ '^-?[0-9]+\.?[0-9]*$' THEN
        BEGIN
            result := CAST(coord AS DECIMAL(15, 10));
            RETURN result;
        EXCEPTION
            WHEN OTHERS THEN
                RETURN NULL;
        END;
    -- Si c'est un format sans point (ex: "242917")
    ELSIF coord ~ '^-?[0-9]{5,7}$' THEN
        BEGIN
            -- Pour les latitudes (2 chiffres avant le point)
            IF LENGTH(REPLACE(coord, '-', '')) = 6 THEN
                result := CAST(
                    SUBSTRING(coord FROM 1 FOR 3) || '.' || 
                    SUBSTRING(coord FROM 4)
                AS DECIMAL(15, 10));
            -- Pour les longitudes (3 chiffres avant le point)  
            ELSIF LENGTH(REPLACE(coord, '-', '')) = 7 THEN
                result := CAST(
                    SUBSTRING(coord FROM 1 FOR 4) || '.' || 
                    SUBSTRING(coord FROM 5)
                AS DECIMAL(15, 10));
            ELSE
                result := CAST(
                    SUBSTRING(coord FROM 1 FOR 2) || '.' || 
                    SUBSTRING(coord FROM 3)
                AS DECIMAL(15, 10));
            END IF;
            RETURN result;
        EXCEPTION
            WHEN OTHERS THEN
                RETURN NULL;
        END;
    ELSE
        RETURN NULL;
    END IF;
END;
$_$;


ALTER FUNCTION public.parse_coordinate(coord text) OWNER TO world_aviation_user;

--
-- Name: parse_coordinate_enhanced(text); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.parse_coordinate_enhanced(coord text) RETURNS numeric
    LANGUAGE plpgsql
    AS $_$
DECLARE
    clean_coord TEXT;
    result DECIMAL(15, 10);
BEGIN
    -- Nettoyer la coordonnée
    clean_coord := TRIM(coord);
    
    -- Si vide ou NULL
    IF clean_coord IS NULL OR clean_coord = '' THEN
        RETURN NULL;
    END IF;
    
    -- Essayer différentes méthodes de parsing
    BEGIN
        -- Méthode 1: Format décimal standard
        IF clean_coord ~ '^-?[0-9]+\.?[0-9]*$' THEN
            result := CAST(clean_coord AS DECIMAL(15, 10));
            RETURN result;
        END IF;
        
        -- Méthode 2: Format sans point (ex: "242917")
        IF clean_coord ~ '^-?[0-9]{5,7}$' THEN
            -- Extraire le signe
            IF clean_coord LIKE '-%' THEN
                clean_coord := SUBSTRING(clean_coord FROM 2);
                result := -1 * CAST(
                    SUBSTRING(clean_coord FROM 1 FOR 2) || '.' || 
                    SUBSTRING(clean_coord FROM 3)
                AS DECIMAL(15, 10));
            ELSE
                result := CAST(
                    SUBSTRING(clean_coord FROM 1 FOR 2) || '.' || 
                    SUBSTRING(clean_coord FROM 3)
                AS DECIMAL(15, 10));
            END IF;
            RETURN result;
        END IF;
        
        -- Méthode 3: Autres formats qu'on pourrait rencontrer
        RETURN NULL;
        
    EXCEPTION
        WHEN OTHERS THEN
            RETURN NULL;
    END;
END;
$_$;


ALTER FUNCTION public.parse_coordinate_enhanced(coord text) OWNER TO world_aviation_user;

--
-- Name: refresh_airport_stats(); Type: FUNCTION; Schema: public; Owner: world_aviation_user
--

CREATE FUNCTION public.refresh_airport_stats() RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    ANALYZE airports;
    -- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_large_airports;
    -- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_major_airports;
END;
$$;


ALTER FUNCTION public.refresh_airport_stats() OWNER TO world_aviation_user;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: aircraft; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.aircraft (
    id integer NOT NULL,
    name character varying(255) NOT NULL,
    iata_code character varying(3),
    icao_code character varying(4)
);


ALTER TABLE public.aircraft OWNER TO world_aviation_user;

--
-- Name: TABLE aircraft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.aircraft IS 'Types et modèles d''avions';


--
-- Name: COLUMN aircraft.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.aircraft.id IS 'Identifiant unique du type d''avion';


--
-- Name: COLUMN aircraft.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.aircraft.name IS 'Nom complet du modèle';


--
-- Name: COLUMN aircraft.iata_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.aircraft.iata_code IS 'Code IATA 3 caractères';


--
-- Name: COLUMN aircraft.icao_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.aircraft.icao_code IS 'Code ICAO 4 caractères';


--
-- Name: aircraft_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.aircraft_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.aircraft_id_seq OWNER TO world_aviation_user;

--
-- Name: aircraft_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.aircraft_id_seq OWNED BY public.aircraft.id;


--
-- Name: airlines; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.airlines (
    id integer NOT NULL,
    openflights_id integer,
    name character varying(255) NOT NULL,
    alias character varying(255),
    iata_code character varying(2),
    icao_code character varying(3),
    callsign character varying(100),
    country character varying(2),
    active boolean DEFAULT true
);


ALTER TABLE public.airlines OWNER TO world_aviation_user;

--
-- Name: TABLE airlines; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.airlines IS 'Compagnies aériennes et opérateurs';


--
-- Name: COLUMN airlines.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.id IS 'Identifiant unique interne';


--
-- Name: COLUMN airlines.openflights_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.openflights_id IS 'ID OpenFlights original';


--
-- Name: COLUMN airlines.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.name IS 'Nom officiel complet de la compagnie';


--
-- Name: COLUMN airlines.alias; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.alias IS 'Nom commun ou abréviation';


--
-- Name: COLUMN airlines.iata_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.iata_code IS 'Code IATA 2 lettres';


--
-- Name: COLUMN airlines.icao_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.icao_code IS 'Code ICAO 3 lettres - UNIQUE';


--
-- Name: COLUMN airlines.callsign; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.callsign IS 'Indicatif radio';


--
-- Name: COLUMN airlines.country; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.country IS 'Code ISO du pays d''enregistrement';


--
-- Name: COLUMN airlines.active; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airlines.active IS 'TRUE si actuellement en activité';


--
-- Name: airlines_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.airlines_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.airlines_id_seq OWNER TO world_aviation_user;

--
-- Name: airlines_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.airlines_id_seq OWNED BY public.airlines.id;


--
-- Name: airport_comments; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.airport_comments (
    id integer NOT NULL,
    thread_ref integer,
    airport_ref integer NOT NULL,
    airport_ident character varying(10) NOT NULL,
    date timestamp without time zone NOT NULL,
    member_nickname character varying(100),
    subject character varying(500),
    body text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.airport_comments OWNER TO world_aviation_user;

--
-- Name: TABLE airport_comments; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.airport_comments IS 'Commentaires et notes des utilisateurs sur les aéroports';


--
-- Name: COLUMN airport_comments.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.id IS 'Identifiant unique du commentaire';


--
-- Name: COLUMN airport_comments.thread_ref; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.thread_ref IS 'Référence au fil de discussion si commentaire groupé';


--
-- Name: COLUMN airport_comments.airport_ref; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.airport_ref IS 'Référence à airports(id)';


--
-- Name: COLUMN airport_comments.airport_ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.airport_ident IS 'Code ICAO/ident de l''aéroport commenté';


--
-- Name: COLUMN airport_comments.date; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.date IS 'Date et heure de publication du commentaire';


--
-- Name: COLUMN airport_comments.member_nickname; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.member_nickname IS 'Pseudonyme de l''auteur du commentaire';


--
-- Name: COLUMN airport_comments.subject; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.subject IS 'Sujet/titre du commentaire';


--
-- Name: COLUMN airport_comments.body; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.body IS 'Contenu complet du commentaire';


--
-- Name: COLUMN airport_comments.created_at; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_comments.created_at IS 'Timestamp de création dans la base de données';


--
-- Name: airport_comments_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.airport_comments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.airport_comments_id_seq OWNER TO world_aviation_user;

--
-- Name: airport_comments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.airport_comments_id_seq OWNED BY public.airport_comments.id;


--
-- Name: airport_frequencies; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.airport_frequencies (
    id integer NOT NULL,
    airport_ref integer NOT NULL,
    airport_ident character varying(10) NOT NULL,
    type character varying(20) NOT NULL,
    description character varying(255),
    frequency_mhz numeric(7,3) NOT NULL,
    CONSTRAINT chk_frequency CHECK (((frequency_mhz >= (0)::numeric) AND (frequency_mhz <= (2000)::numeric)))
);


ALTER TABLE public.airport_frequencies OWNER TO world_aviation_user;

--
-- Name: TABLE airport_frequencies; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.airport_frequencies IS 'Fréquences radio pour communications vocales aéroportuaires';


--
-- Name: COLUMN airport_frequencies.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.id IS 'Identifiant unique de la fréquence';


--
-- Name: COLUMN airport_frequencies.airport_ref; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.airport_ref IS 'Référence à airports(id)';


--
-- Name: COLUMN airport_frequencies.airport_ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.airport_ident IS 'Référence à airports(ident) pour compatibilité';


--
-- Name: COLUMN airport_frequencies.type; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.type IS 'Type de service radio: TWR=tour, GND=sol, ATIS=météo auto, APP=approche, DEP=départ, CTAF/ATF=fréquence commune, UNICOM=station sol, etc.';


--
-- Name: COLUMN airport_frequencies.description; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.description IS 'Description complète telle qu''utilisée dans les communications (ex: "Paris Charles de Gaulle Tower")';


--
-- Name: COLUMN airport_frequencies.frequency_mhz; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airport_frequencies.frequency_mhz IS 'Fréquence radio en mégahertz (généralement VHF: 118-137 MHz pour aviation civile)';


--
-- Name: airport_frequencies_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.airport_frequencies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.airport_frequencies_id_seq OWNER TO world_aviation_user;

--
-- Name: airport_frequencies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.airport_frequencies_id_seq OWNED BY public.airport_frequencies.id;


--
-- Name: airports_old; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.airports_old (
    id integer NOT NULL,
    ident character varying(10) NOT NULL,
    iata_code character varying(10),
    icao_code character varying(4),
    gps_code character varying(10),
    local_code character varying(10),
    openflights_id integer,
    type public.airport_type_enum,
    name character varying(255) NOT NULL,
    municipality character varying(255),
    latitude_deg numeric(12,8) NOT NULL,
    longitude_deg numeric(12,8) NOT NULL,
    elevation_ft integer,
    continent public.continent_enum NOT NULL,
    iso_country character varying(2) NOT NULL,
    iso_region character varying(10),
    scheduled_service boolean DEFAULT false,
    timezone_offset numeric(4,2),
    dst public.dst_enum,
    tz_database character varying(50),
    home_link text,
    wikipedia_link text,
    keywords text,
    source character varying(50) DEFAULT 'OurAirports'::character varying,
    CONSTRAINT chk_latitude CHECK (((latitude_deg >= ('-90'::integer)::numeric) AND (latitude_deg <= (90)::numeric))),
    CONSTRAINT chk_longitude CHECK (((longitude_deg >= ('-180'::integer)::numeric) AND (longitude_deg <= (180)::numeric)))
);


ALTER TABLE public.airports_old OWNER TO world_aviation_user;

--
-- Name: TABLE airports_old; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.airports_old IS 'Table principale des aéroports, héliports, ports et gares - Fusion OurAirports et OpenFlights';


--
-- Name: COLUMN airports_old.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.id IS 'Identifiant unique interne PostgreSQL (clé primaire auto-incrémentée)';


--
-- Name: COLUMN airports_old.ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.ident IS 'Identifiant texte principal (priorité au code ICAO si disponible, sinon code local ou généré)';


--
-- Name: COLUMN airports_old.iata_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.iata_code IS 'Code IATA 3 lettres (ex: CDG, JFK, LHR) - ATTENTION: Peut avoir des duplicatas entre différents aéroports (surtout petits aéroports avec codes locaux)';


--
-- Name: COLUMN airports_old.icao_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.icao_code IS 'Code ICAO 4 lettres (ex: LFPG, KJFK, EGLL) - standard international, TOUJOURS UNIQUE dans le monde';


--
-- Name: COLUMN airports_old.gps_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.gps_code IS 'Code utilisé dans les bases GPS aviation (généralement identique à ICAO)';


--
-- Name: COLUMN airports_old.local_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.local_code IS 'Code local du pays (ex: codes FAA aux USA)';


--
-- Name: COLUMN airports_old.openflights_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.openflights_id IS 'ID OpenFlights original pour traçabilité et fusion des données';


--
-- Name: COLUMN airports_old.type; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.type IS 'Type d''installation: large/medium/small_airport, heliport, seaplane_base, balloonport, closed_airport, station (train), port (ferry)';


--
-- Name: COLUMN airports_old.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.name IS 'Nom officiel complet incluant le type (ex: "Paris Charles de Gaulle Airport")';


--
-- Name: COLUMN airports_old.municipality; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.municipality IS 'Ville ou commune principale desservie (peut différer de la localisation physique)';


--
-- Name: COLUMN airports_old.latitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.latitude_deg IS 'Latitude en degrés décimaux (positif=Nord, négatif=Sud, précision 8 décimales ≈ 1mm)';


--
-- Name: COLUMN airports_old.longitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.longitude_deg IS 'Longitude en degrés décimaux (positif=Est, négatif=Ouest, précision 8 décimales)';


--
-- Name: COLUMN airports_old.elevation_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.elevation_ft IS 'Altitude au-dessus du niveau de la mer en pieds (MSL - Mean Sea Level)';


--
-- Name: COLUMN airports_old.continent; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.continent IS 'Code du continent pour filtrage rapide';


--
-- Name: COLUMN airports_old.iso_country; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.iso_country IS 'Code ISO du pays (foreign key vers countries)';


--
-- Name: COLUMN airports_old.iso_region; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.iso_region IS 'Code de la région administrative (foreign key vers regions)';


--
-- Name: COLUMN airports_old.scheduled_service; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.scheduled_service IS 'TRUE si l''aéroport a des vols commerciaux réguliers';


--
-- Name: COLUMN airports_old.timezone_offset; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.timezone_offset IS 'Décalage horaire par rapport à UTC en heures (ex: 5.5 pour l''Inde)';


--
-- Name: COLUMN airports_old.dst; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.dst IS 'Type de gestion heure d''été: E=Europe, A=USA/Canada, S=Amérique Sud, O=Australie, Z=Nouvelle-Zélande, N=Aucun, U=Inconnu';


--
-- Name: COLUMN airports_old.tz_database; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.tz_database IS 'Nom du fuseau dans la base tz/Olson (ex: "Europe/Paris", "America/New_York")';


--
-- Name: COLUMN airports_old.home_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.home_link IS 'URL du site web officiel de l''aéroport';


--
-- Name: COLUMN airports_old.wikipedia_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.wikipedia_link IS 'Lien vers l''article Wikipedia de l''aéroport';


--
-- Name: COLUMN airports_old.keywords; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.keywords IS 'Mots-clés pour recherche: anciens noms, codes obsolètes, noms en langues locales, destinations touristiques';


--
-- Name: COLUMN airports_old.source; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports_old.source IS 'Source des données: OurAirports, OpenFlights/Legacy, ou User (contribution non vérifiée)';


--
-- Name: airports_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.airports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.airports_id_seq OWNER TO world_aviation_user;

--
-- Name: airports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.airports_id_seq OWNED BY public.airports_old.id;


--
-- Name: airports; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.airports (
    id integer DEFAULT nextval('public.airports_id_seq'::regclass) NOT NULL,
    ident character varying(10) NOT NULL,
    iata_code character varying(10),
    icao_code character varying(4),
    gps_code character varying(10),
    local_code character varying(10),
    openflights_id integer,
    type public.airport_type_enum,
    name character varying(255) NOT NULL,
    municipality character varying(255),
    latitude_deg numeric(12,8) NOT NULL,
    longitude_deg numeric(12,8) NOT NULL,
    elevation_ft integer,
    continent public.continent_enum NOT NULL,
    iso_country character varying(2) NOT NULL,
    iso_region character varying(10),
    scheduled_service boolean DEFAULT false,
    timezone_offset numeric(4,2),
    dst public.dst_enum,
    tz_database character varying(50),
    home_link text,
    wikipedia_link text,
    keywords text,
    source character varying(50) DEFAULT 'OurAirports'::character varying,
    CONSTRAINT chk_latitude CHECK (((latitude_deg >= ('-90'::integer)::numeric) AND (latitude_deg <= (90)::numeric))),
    CONSTRAINT chk_longitude CHECK (((longitude_deg >= ('-180'::integer)::numeric) AND (longitude_deg <= (180)::numeric)))
);


ALTER TABLE public.airports OWNER TO world_aviation_user;

--
-- Name: COLUMN airports.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.id IS 'Identifiant unique interne PostgreSQL (clé primaire auto-incrémentée)';


--
-- Name: COLUMN airports.ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.ident IS 'Identifiant texte principal (priorité au code ICAO si disponible, sinon code local ou généré)';


--
-- Name: COLUMN airports.iata_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.iata_code IS 'Code IATA 3 lettres (ex: CDG, JFK, LHR) - ATTENTION: Peut avoir des duplicatas entre différents aéroports (surtout petits aéroports avec codes locaux)';


--
-- Name: COLUMN airports.icao_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.icao_code IS 'Code ICAO 4 lettres (ex: LFPG, KJFK, EGLL) - standard international, TOUJOURS UNIQUE dans le monde';


--
-- Name: COLUMN airports.gps_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.gps_code IS 'Code utilisé dans les bases GPS aviation (généralement identique à ICAO)';


--
-- Name: COLUMN airports.local_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.local_code IS 'Code local du pays (ex: codes FAA aux USA)';


--
-- Name: COLUMN airports.openflights_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.openflights_id IS 'ID OpenFlights original pour traçabilité et fusion des données';


--
-- Name: COLUMN airports.type; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.type IS 'Type d''installation: large/medium/small_airport, heliport, seaplane_base, balloonport, closed_airport, station (train), port (ferry)';


--
-- Name: COLUMN airports.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.name IS 'Nom officiel complet incluant le type (ex: "Paris Charles de Gaulle Airport")';


--
-- Name: COLUMN airports.municipality; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.municipality IS 'Ville ou commune principale desservie (peut différer de la localisation physique)';


--
-- Name: COLUMN airports.latitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.latitude_deg IS 'Latitude en degrés décimaux (positif=Nord, négatif=Sud, précision 8 décimales ≈ 1mm)';


--
-- Name: COLUMN airports.longitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.longitude_deg IS 'Longitude en degrés décimaux (positif=Est, négatif=Ouest, précision 8 décimales)';


--
-- Name: COLUMN airports.elevation_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.elevation_ft IS 'Altitude au-dessus du niveau de la mer en pieds (MSL - Mean Sea Level)';


--
-- Name: COLUMN airports.continent; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.continent IS 'Code du continent pour filtrage rapide';


--
-- Name: COLUMN airports.iso_country; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.iso_country IS 'Code ISO du pays (foreign key vers countries)';


--
-- Name: COLUMN airports.iso_region; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.iso_region IS 'Code de la région administrative (foreign key vers regions)';


--
-- Name: COLUMN airports.scheduled_service; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.scheduled_service IS 'TRUE si l''aéroport a des vols commerciaux réguliers';


--
-- Name: COLUMN airports.timezone_offset; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.timezone_offset IS 'Décalage horaire par rapport à UTC en heures (ex: 5.5 pour l''Inde)';


--
-- Name: COLUMN airports.dst; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.dst IS 'Type de gestion heure d''été: E=Europe, A=USA/Canada, S=Amérique Sud, O=Australie, Z=Nouvelle-Zélande, N=Aucun, U=Inconnu';


--
-- Name: COLUMN airports.tz_database; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.tz_database IS 'Nom du fuseau dans la base tz/Olson (ex: "Europe/Paris", "America/New_York")';


--
-- Name: COLUMN airports.home_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.home_link IS 'URL du site web officiel de l''aéroport';


--
-- Name: COLUMN airports.wikipedia_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.wikipedia_link IS 'Lien vers l''article Wikipedia de l''aéroport';


--
-- Name: COLUMN airports.keywords; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.keywords IS 'Mots-clés pour recherche: anciens noms, codes obsolètes, noms en langues locales, destinations touristiques';


--
-- Name: COLUMN airports.source; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.airports.source IS 'Source des données: OurAirports, OpenFlights/Legacy, ou User (contribution non vérifiée)';


--
-- Name: countries; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.countries (
    id integer NOT NULL,
    iso_code character varying(2) NOT NULL,
    name character varying(255) NOT NULL,
    continent public.continent_enum NOT NULL,
    wikipedia_link text,
    keywords text,
    dafif_code character varying(2),
    CONSTRAINT chk_iso_code CHECK (((iso_code)::text ~ '^[A-Z]{2}$'::text))
);


ALTER TABLE public.countries OWNER TO world_aviation_user;

--
-- Name: TABLE countries; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.countries IS 'Table de référence des pays et territoires selon ISO 3166-1';


--
-- Name: COLUMN countries.iso_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.iso_code IS 'Code ISO 3166-1 alpha-2 du pays (ex: FR, US, GB)';


--
-- Name: COLUMN countries.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.name IS 'Nom complet du pays en anglais';


--
-- Name: COLUMN countries.continent; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.continent IS 'Code du continent: AF=Afrique, AN=Antarctique, AS=Asie, EU=Europe, NA=Amérique du Nord, OC=Océanie, SA=Amérique du Sud';


--
-- Name: COLUMN countries.wikipedia_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.wikipedia_link IS 'Lien vers l''article Wikipedia du pays';


--
-- Name: COLUMN countries.keywords; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.keywords IS 'Mots-clés de recherche séparés par des virgules (noms alternatifs, traductions)';


--
-- Name: COLUMN countries.dafif_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.countries.dafif_code IS 'Code DAFIF historique (obsolète, conservé pour compatibilité)';


--
-- Name: countries_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.countries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.countries_id_seq OWNER TO world_aviation_user;

--
-- Name: countries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.countries_id_seq OWNED BY public.countries.id;


--
-- Name: equipment_parsing_analysis; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.equipment_parsing_analysis (
    equipment text,
    nombre_codes integer,
    codes_array text[]
);


ALTER TABLE public.equipment_parsing_analysis OWNER TO world_aviation_user;

--
-- Name: missing_routes_analysis; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.missing_routes_analysis (
    airline_code character varying(3),
    airline_id_openflights integer,
    source_airport_code character varying(4),
    source_airport_id_openflights integer,
    destination_airport_code character varying(4),
    destination_airport_id_openflights integer,
    codeshare character varying(1),
    stops integer,
    equipment text,
    probleme text,
    airline_id_trouve integer,
    source_airport_id_trouve integer,
    destination_airport_id_trouve integer,
    airline_name character varying(255),
    source_airport_name character varying(255),
    destination_airport_name character varying(255)
);


ALTER TABLE public.missing_routes_analysis OWNER TO world_aviation_user;

--
-- Name: mv_large_airports; Type: MATERIALIZED VIEW; Schema: public; Owner: world_aviation_user
--

CREATE MATERIALIZED VIEW public.mv_large_airports AS
 SELECT id,
    ident,
    iata_code,
    icao_code,
    name,
    type,
    latitude_deg,
    longitude_deg,
    iso_country
   FROM public.airports
  WHERE ((type = 'large_airport'::public.airport_type_enum) AND (scheduled_service = true))
  ORDER BY name
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_large_airports OWNER TO world_aviation_user;

--
-- Name: mv_major_airports; Type: MATERIALIZED VIEW; Schema: public; Owner: world_aviation_user
--

CREATE MATERIALIZED VIEW public.mv_major_airports AS
 SELECT id,
    ident,
    iata_code,
    icao_code,
    name,
    type,
    latitude_deg,
    longitude_deg,
    iso_country
   FROM public.airports
  WHERE ((type = ANY (ARRAY['large_airport'::public.airport_type_enum, 'medium_airport'::public.airport_type_enum])) AND (scheduled_service = true))
  ORDER BY type, name
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_major_airports OWNER TO world_aviation_user;

--
-- Name: navaids; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.navaids (
    id integer NOT NULL,
    filename character varying(255),
    ident character varying(10) NOT NULL,
    name character varying(255) NOT NULL,
    type character varying(20) NOT NULL,
    frequency_khz integer,
    dme_frequency_khz integer,
    dme_channel character varying(10),
    latitude_deg numeric(12,8) NOT NULL,
    longitude_deg numeric(12,8) NOT NULL,
    elevation_ft integer,
    iso_country character varying(2) NOT NULL,
    dme_latitude_deg numeric(12,8),
    dme_longitude_deg numeric(12,8),
    dme_elevation_ft integer,
    slaved_variation_deg numeric(6,3),
    magnetic_variation_deg numeric(6,3),
    usage_type character varying(10),
    power character varying(10),
    associated_airport character varying(10),
    CONSTRAINT navaids_power_check CHECK (((power)::text = ANY (ARRAY[('HIGH'::character varying)::text, ('MEDIUM'::character varying)::text, ('LOW'::character varying)::text, ('UNKNOWN'::character varying)::text]))),
    CONSTRAINT navaids_type_check CHECK (((type)::text = ANY (ARRAY[('DME'::character varying)::text, ('NDB'::character varying)::text, ('NDB-DME'::character varying)::text, ('TACAN'::character varying)::text, ('VOR'::character varying)::text, ('VOR-DME'::character varying)::text, ('VORTAC'::character varying)::text])))
);


ALTER TABLE public.navaids OWNER TO world_aviation_user;

--
-- Name: TABLE navaids; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.navaids IS 'NAVAIDS = Aides à la Navigation Radio. Balises au sol qui émettent des signaux radio pour guider les avions';


--
-- Name: COLUMN navaids.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.id IS 'Numéro d''identification unique de la balise';


--
-- Name: COLUMN navaids.filename; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.filename IS 'Nom de fichier unique créé à partir du nom de la balise + pays';


--
-- Name: COLUMN navaids.ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.ident IS 'Code court de 1 à 3 lettres que la balise transmet';


--
-- Name: COLUMN navaids.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.name IS 'Nom complet en langage courant de la balise';


--
-- Name: COLUMN navaids.type; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.type IS 'Type d''équipement: VOR, NDB, DME, VOR-DME, TACAN, VORTAC, NDB-DME';


--
-- Name: COLUMN navaids.frequency_khz; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.frequency_khz IS 'Fréquence radio de la balise en kilohertz';


--
-- Name: COLUMN navaids.latitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.latitude_deg IS 'Position Nord-Sud de l''antenne en degrés décimaux';


--
-- Name: COLUMN navaids.longitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.longitude_deg IS 'Position Est-Ouest de l''antenne en degrés décimaux';


--
-- Name: COLUMN navaids.elevation_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.elevation_ft IS 'Altitude de l''antenne au-dessus du niveau de la mer en pieds';


--
-- Name: COLUMN navaids.iso_country; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.iso_country IS 'Code à 2 lettres du pays qui exploite cette balise';


--
-- Name: COLUMN navaids.associated_airport; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.navaids.associated_airport IS 'Code ICAO/ident de l''aéroport principal desservi';


--
-- Name: navaids_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.navaids_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.navaids_id_seq OWNER TO world_aviation_user;

--
-- Name: navaids_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.navaids_id_seq OWNED BY public.navaids.id;


--
-- Name: of_airlines_staging; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.of_airlines_staging (
    airline_id_openflights text,
    name text,
    alias text,
    iata_code text,
    icao_code text,
    callsign text,
    country text,
    active text
);


ALTER TABLE public.of_airlines_staging OWNER TO world_aviation_user;

--
-- Name: openflights_routes_temp; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.openflights_routes_temp (
    airline_code character varying(3),
    airline_id_openflights integer,
    source_airport_code character varying(4),
    source_airport_id_openflights integer,
    destination_airport_code character varying(4),
    destination_airport_id_openflights integer,
    codeshare character varying(1),
    stops integer,
    equipment text
);


ALTER TABLE public.openflights_routes_temp OWNER TO world_aviation_user;

--
-- Name: TABLE openflights_routes_temp; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.openflights_routes_temp IS 'Table temporaire pour import CSV des routes OpenFlights';


--
-- Name: passengers_temp; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.passengers_temp (
    passenger_id text,
    first_name text,
    last_name text,
    gender text,
    age text,
    nationality text,
    airport_name text,
    airport_country_code text,
    country_name text,
    airport_continent text,
    continents text,
    departure_date text,
    arrival_airport text,
    pilot_name text,
    flight_status text
);


ALTER TABLE public.passengers_temp OWNER TO world_aviation_user;

--
-- Name: regions; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.regions (
    id integer NOT NULL,
    code character varying(10) NOT NULL,
    local_code character varying(10) NOT NULL,
    name character varying(255) NOT NULL,
    continent public.continent_enum NOT NULL,
    iso_country character varying(2) NOT NULL,
    wikipedia_link text,
    keywords text
);


ALTER TABLE public.regions OWNER TO world_aviation_user;

--
-- Name: TABLE regions; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.regions IS 'Subdivisions administratives des pays (provinces, états, régions)';


--
-- Name: COLUMN regions.code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.code IS 'Identifiant unique global: code pays + tiret + code local (ex: US-CA pour Californie)';


--
-- Name: COLUMN regions.local_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.local_code IS 'Code local de la subdivision selon ISO 3166-2 quand disponible';


--
-- Name: COLUMN regions.name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.name IS 'Nom complet de la subdivision en anglais';


--
-- Name: COLUMN regions.continent; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.continent IS 'Code du continent pour redondance et performance des requêtes';


--
-- Name: COLUMN regions.iso_country; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.iso_country IS 'Référence au code ISO du pays parent';


--
-- Name: COLUMN regions.wikipedia_link; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.wikipedia_link IS 'Lien vers l''article Wikipedia de la région';


--
-- Name: COLUMN regions.keywords; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.regions.keywords IS 'Noms alternatifs et traductions locales pour faciliter la recherche';


--
-- Name: regions_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.regions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.regions_id_seq OWNER TO world_aviation_user;

--
-- Name: regions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.regions_id_seq OWNED BY public.regions.id;


--
-- Name: route_aircraft; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.route_aircraft (
    route_id integer NOT NULL,
    aircraft_id integer NOT NULL
);


ALTER TABLE public.route_aircraft OWNER TO world_aviation_user;

--
-- Name: TABLE route_aircraft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.route_aircraft IS 'Liaison many-to-many entre routes et avions';


--
-- Name: COLUMN route_aircraft.route_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.route_aircraft.route_id IS 'Référence à routes(id)';


--
-- Name: COLUMN route_aircraft.aircraft_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.route_aircraft.aircraft_id IS 'Référence à aircraft(id)';


--
-- Name: routes; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.routes (
    id integer NOT NULL,
    airline_code character varying(3) NOT NULL,
    airline_id integer,
    source_airport_code character varying(4) NOT NULL,
    source_airport_id integer NOT NULL,
    destination_airport_code character varying(4) NOT NULL,
    destination_airport_id integer NOT NULL,
    codeshare boolean DEFAULT false,
    stops integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_different_airports CHECK ((source_airport_id <> destination_airport_id)),
    CONSTRAINT routes_stops_check CHECK ((stops >= 0))
);


ALTER TABLE public.routes OWNER TO world_aviation_user;

--
-- Name: TABLE routes; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.routes IS 'Routes commerciales entre aéroports';


--
-- Name: COLUMN routes.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.id IS 'Identifiant unique de la route';


--
-- Name: COLUMN routes.airline_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.airline_code IS 'Code IATA ou ICAO de la compagnie';


--
-- Name: COLUMN routes.airline_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.airline_id IS 'Référence à airlines(id)';


--
-- Name: COLUMN routes.source_airport_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.source_airport_code IS 'Code de l''aéroport de départ';


--
-- Name: COLUMN routes.source_airport_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.source_airport_id IS 'Référence à airports(id) départ';


--
-- Name: COLUMN routes.destination_airport_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.destination_airport_code IS 'Code de l''aéroport d''arrivée';


--
-- Name: COLUMN routes.destination_airport_id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.destination_airport_id IS 'Référence à airports(id) arrivée';


--
-- Name: COLUMN routes.codeshare; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.codeshare IS 'TRUE si partage de code';


--
-- Name: COLUMN routes.stops; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.stops IS 'Nombre d''escales (0=direct)';


--
-- Name: COLUMN routes.created_at; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.routes.created_at IS 'Date d''insertion';


--
-- Name: routes_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.routes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.routes_id_seq OWNER TO world_aviation_user;

--
-- Name: routes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.routes_id_seq OWNED BY public.routes.id;


--
-- Name: routes_staging; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.routes_staging (
    airline_code character varying(10),
    airline_id_openflights integer,
    source_airport_code character varying(10),
    source_airport_id_openflights integer,
    destination_airport_code character varying(10),
    destination_airport_id_openflights integer,
    codeshare character varying(5),
    stops integer,
    equipment text
);


ALTER TABLE public.routes_staging OWNER TO world_aviation_user;

--
-- Name: TABLE routes_staging; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.routes_staging IS 'Table temporaire pour import CSV des routes OpenFlights';


--
-- Name: runways; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.runways (
    id integer NOT NULL,
    airport_ref integer NOT NULL,
    airport_ident character varying(10) NOT NULL,
    length_ft integer,
    width_ft integer,
    surface character varying(200),
    lighted boolean DEFAULT false,
    closed boolean DEFAULT false,
    le_ident character varying(10),
    le_latitude_deg numeric(12,8),
    le_longitude_deg numeric(12,8),
    le_elevation_ft integer,
    le_heading_degt numeric(5,2),
    le_displaced_threshold_ft integer,
    he_ident character varying(10),
    he_latitude_deg numeric(12,8),
    he_longitude_deg numeric(12,8),
    he_elevation_ft integer,
    he_heading_degt numeric(5,2),
    he_displaced_threshold_ft integer
);


ALTER TABLE public.runways OWNER TO world_aviation_user;

--
-- Name: TABLE runways; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.runways IS 'Pistes d''atterrissage, surfaces pour hélicoptères et hydravions';


--
-- Name: COLUMN runways.id; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.id IS 'Identifiant unique de la piste';


--
-- Name: COLUMN runways.airport_ref; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.airport_ref IS 'Référence à airports(id) - clé étrangère numérique';


--
-- Name: COLUMN runways.airport_ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.airport_ident IS 'Référence à airports(ident) - clé étrangère textuelle pour compatibilité';


--
-- Name: COLUMN runways.length_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.length_ft IS 'Longueur totale de la surface en pieds (incluant zones de dépassement)';


--
-- Name: COLUMN runways.width_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.width_ft IS 'Largeur de la surface en pieds';


--
-- Name: COLUMN runways.surface; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.surface IS 'Type de revêtement: ASP=asphalte, CON=béton, GRS=herbe, GRE=gravier, TURF=gazon, WATER=eau, UNK=inconnu, etc.';


--
-- Name: COLUMN runways.lighted; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.lighted IS 'TRUE si la piste est éclairée pour opérations de nuit';


--
-- Name: COLUMN runways.closed; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.closed IS 'TRUE si la piste est actuellement fermée/hors service';


--
-- Name: COLUMN runways.le_ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_ident IS 'Identifiant de l''extrémité basse (Low End - numéro le plus petit, ex: 09L)';


--
-- Name: COLUMN runways.le_latitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_latitude_deg IS 'Latitude du centre de l''extrémité basse';


--
-- Name: COLUMN runways.le_longitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_longitude_deg IS 'Longitude du centre de l''extrémité basse';


--
-- Name: COLUMN runways.le_elevation_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_elevation_ft IS 'Altitude MSL de l''extrémité basse en pieds';


--
-- Name: COLUMN runways.le_heading_degt; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_heading_degt IS 'Cap vrai (True heading) de l''extrémité basse en degrés (0-359)';


--
-- Name: COLUMN runways.le_displaced_threshold_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.le_displaced_threshold_ft IS 'Longueur du seuil décalé côté basse en pieds (zone non utilisable pour atterrissage)';


--
-- Name: COLUMN runways.he_ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_ident IS 'Identifiant de l''extrémité haute (High End - numéro le plus grand, ex: 27R)';


--
-- Name: COLUMN runways.he_latitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_latitude_deg IS 'Latitude du centre de l''extrémité haute';


--
-- Name: COLUMN runways.he_longitude_deg; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_longitude_deg IS 'Longitude du centre de l''extrémité haute';


--
-- Name: COLUMN runways.he_elevation_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_elevation_ft IS 'Altitude MSL de l''extrémité haute en pieds';


--
-- Name: COLUMN runways.he_heading_degt; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_heading_degt IS 'Cap vrai de l''extrémité haute en degrés (opposé au LE ± 180°)';


--
-- Name: COLUMN runways.he_displaced_threshold_ft; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.runways.he_displaced_threshold_ft IS 'Longueur du seuil décalé côté haute en pieds';


--
-- Name: runways_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.runways_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.runways_id_seq OWNER TO world_aviation_user;

--
-- Name: runways_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.runways_id_seq OWNED BY public.runways.id;


--
-- Name: waypoints; Type: TABLE; Schema: public; Owner: world_aviation_user
--

CREATE TABLE public.waypoints (
    id integer NOT NULL,
    country_code character varying(2) NOT NULL,
    country_name character varying(255) NOT NULL,
    ident character varying(10) NOT NULL,
    latitude numeric(15,10) NOT NULL,
    longitude numeric(15,10) NOT NULL
);


ALTER TABLE public.waypoints OWNER TO world_aviation_user;

--
-- Name: TABLE waypoints; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON TABLE public.waypoints IS 'Points de cheminement pour navigation aérienne (intersections de routes aériennes)';


--
-- Name: COLUMN waypoints.country_code; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.waypoints.country_code IS 'Code ISO du pays où le waypoint est enregistré';


--
-- Name: COLUMN waypoints.country_name; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.waypoints.country_name IS 'Nom du pays (dénormalisé pour performance)';


--
-- Name: COLUMN waypoints.ident; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.waypoints.ident IS 'Identifiant du waypoint (généralement 5 caractères alphanumériques)';


--
-- Name: COLUMN waypoints.latitude; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.waypoints.latitude IS 'Latitude exacte du point de cheminement';


--
-- Name: COLUMN waypoints.longitude; Type: COMMENT; Schema: public; Owner: world_aviation_user
--

COMMENT ON COLUMN public.waypoints.longitude IS 'Longitude exacte du point de cheminement';


--
-- Name: waypoints_id_seq; Type: SEQUENCE; Schema: public; Owner: world_aviation_user
--

CREATE SEQUENCE public.waypoints_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.waypoints_id_seq OWNER TO world_aviation_user;

--
-- Name: waypoints_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: world_aviation_user
--

ALTER SEQUENCE public.waypoints_id_seq OWNED BY public.waypoints.id;


--
-- Name: aircraft id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.aircraft ALTER COLUMN id SET DEFAULT nextval('public.aircraft_id_seq'::regclass);


--
-- Name: airlines id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airlines ALTER COLUMN id SET DEFAULT nextval('public.airlines_id_seq'::regclass);


--
-- Name: airport_comments id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_comments ALTER COLUMN id SET DEFAULT nextval('public.airport_comments_id_seq'::regclass);


--
-- Name: airport_frequencies id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_frequencies ALTER COLUMN id SET DEFAULT nextval('public.airport_frequencies_id_seq'::regclass);


--
-- Name: airports_old id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old ALTER COLUMN id SET DEFAULT nextval('public.airports_id_seq'::regclass);


--
-- Name: countries id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.countries ALTER COLUMN id SET DEFAULT nextval('public.countries_id_seq'::regclass);


--
-- Name: navaids id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.navaids ALTER COLUMN id SET DEFAULT nextval('public.navaids_id_seq'::regclass);


--
-- Name: regions id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.regions ALTER COLUMN id SET DEFAULT nextval('public.regions_id_seq'::regclass);


--
-- Name: routes id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.routes ALTER COLUMN id SET DEFAULT nextval('public.routes_id_seq'::regclass);


--
-- Name: runways id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.runways ALTER COLUMN id SET DEFAULT nextval('public.runways_id_seq'::regclass);


--
-- Name: waypoints id; Type: DEFAULT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.waypoints ALTER COLUMN id SET DEFAULT nextval('public.waypoints_id_seq'::regclass);


--
-- Name: aircraft aircraft_iata_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.aircraft
    ADD CONSTRAINT aircraft_iata_code_key UNIQUE (iata_code);


--
-- Name: aircraft aircraft_icao_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.aircraft
    ADD CONSTRAINT aircraft_icao_code_key UNIQUE (icao_code);


--
-- Name: aircraft aircraft_name_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.aircraft
    ADD CONSTRAINT aircraft_name_key UNIQUE (name);


--
-- Name: aircraft aircraft_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.aircraft
    ADD CONSTRAINT aircraft_pkey PRIMARY KEY (id);


--
-- Name: airlines airlines_icao_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_icao_code_key UNIQUE (icao_code);


--
-- Name: airlines airlines_openflights_id_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_openflights_id_key UNIQUE (openflights_id);


--
-- Name: airlines airlines_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_pkey PRIMARY KEY (id);


--
-- Name: airport_comments airport_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_comments
    ADD CONSTRAINT airport_comments_pkey PRIMARY KEY (id);


--
-- Name: airport_frequencies airport_frequencies_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_frequencies
    ADD CONSTRAINT airport_frequencies_pkey PRIMARY KEY (id);


--
-- Name: airports_old airports_icao_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_icao_code_key UNIQUE (icao_code);


--
-- Name: airports_old airports_ident_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_ident_key UNIQUE (ident);


--
-- Name: airports airports_new_icao_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports
    ADD CONSTRAINT airports_new_icao_code_key UNIQUE (icao_code);


--
-- Name: airports airports_new_ident_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports
    ADD CONSTRAINT airports_new_ident_key UNIQUE (ident);


--
-- Name: airports airports_new_openflights_id_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports
    ADD CONSTRAINT airports_new_openflights_id_key UNIQUE (openflights_id);


--
-- Name: airports airports_new_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports
    ADD CONSTRAINT airports_new_pkey PRIMARY KEY (id);


--
-- Name: airports_old airports_openflights_id_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_openflights_id_key UNIQUE (openflights_id);


--
-- Name: airports_old airports_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_pkey PRIMARY KEY (id);


--
-- Name: countries countries_iso_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.countries
    ADD CONSTRAINT countries_iso_code_key UNIQUE (iso_code);


--
-- Name: countries countries_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.countries
    ADD CONSTRAINT countries_pkey PRIMARY KEY (id);


--
-- Name: navaids navaids_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.navaids
    ADD CONSTRAINT navaids_pkey PRIMARY KEY (id);


--
-- Name: regions regions_code_key; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.regions
    ADD CONSTRAINT regions_code_key UNIQUE (code);


--
-- Name: regions regions_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.regions
    ADD CONSTRAINT regions_pkey PRIMARY KEY (id);


--
-- Name: route_aircraft route_aircraft_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.route_aircraft
    ADD CONSTRAINT route_aircraft_pkey PRIMARY KEY (route_id, aircraft_id);


--
-- Name: routes routes_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.routes
    ADD CONSTRAINT routes_pkey PRIMARY KEY (id);


--
-- Name: runways runways_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.runways
    ADD CONSTRAINT runways_pkey PRIMARY KEY (id);


--
-- Name: waypoints uk_waypoint_country_ident; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.waypoints
    ADD CONSTRAINT uk_waypoint_country_ident UNIQUE (country_code, ident);


--
-- Name: waypoints waypoints_pkey; Type: CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.waypoints
    ADD CONSTRAINT waypoints_pkey PRIMARY KEY (id);


--
-- Name: airports_new_iata_code_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_iata_code_idx ON public.airports USING btree (iata_code) WHERE (iata_code IS NOT NULL);


--
-- Name: airports_new_icao_code_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_icao_code_idx ON public.airports USING btree (icao_code) WHERE (icao_code IS NOT NULL);


--
-- Name: airports_new_ident_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_ident_idx ON public.airports USING btree (ident);


--
-- Name: airports_new_iso_country_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_iso_country_idx ON public.airports USING btree (iso_country);


--
-- Name: airports_new_iso_region_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_iso_region_idx ON public.airports USING btree (iso_region);


--
-- Name: airports_new_point_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_point_idx ON public.airports USING gist (point((longitude_deg)::double precision, (latitude_deg)::double precision));


--
-- Name: airports_new_scheduled_service_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_scheduled_service_idx ON public.airports USING btree (scheduled_service) WHERE (scheduled_service = true);


--
-- Name: airports_new_type_idx; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX airports_new_type_idx ON public.airports USING btree (type);


--
-- Name: idx_aircraft_iata; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_aircraft_iata ON public.aircraft USING btree (iata_code);


--
-- Name: idx_aircraft_icao; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_aircraft_icao ON public.aircraft USING btree (icao_code);


--
-- Name: idx_airports_bounds_country; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_bounds_country ON public.airports USING btree (latitude_deg, longitude_deg, iso_country);


--
-- Name: idx_airports_country; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_country ON public.airports_old USING btree (iso_country);


--
-- Name: idx_airports_iata; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_iata ON public.airports_old USING btree (iata_code) WHERE (iata_code IS NOT NULL);


--
-- Name: idx_airports_iata_upper; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_iata_upper ON public.airports USING btree (upper((iata_code)::text));


--
-- Name: idx_airports_icao; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_icao ON public.airports_old USING btree (icao_code) WHERE (icao_code IS NOT NULL);


--
-- Name: idx_airports_icao_upper; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_icao_upper ON public.airports USING btree (upper((icao_code)::text));


--
-- Name: idx_airports_ident; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_ident ON public.airports_old USING btree (ident);


--
-- Name: idx_airports_ident_upper; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_ident_upper ON public.airports USING btree (upper((ident)::text));


--
-- Name: idx_airports_lat_lon; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_lat_lon ON public.airports USING btree (latitude_deg, longitude_deg);


--
-- Name: idx_airports_latitude; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_latitude ON public.airports USING btree (latitude_deg);


--
-- Name: idx_airports_location; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_location ON public.airports_old USING gist (point((longitude_deg)::double precision, (latitude_deg)::double precision));


--
-- Name: idx_airports_longitude; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_longitude ON public.airports USING btree (longitude_deg);


--
-- Name: idx_airports_map_query; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_map_query ON public.airports USING btree (latitude_deg, longitude_deg, type, scheduled_service);


--
-- Name: idx_airports_region; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_region ON public.airports_old USING btree (iso_region);


--
-- Name: idx_airports_scheduled; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_scheduled ON public.airports_old USING btree (scheduled_service) WHERE (scheduled_service = true);


--
-- Name: idx_airports_search_gin; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_search_gin ON public.airports USING gin (to_tsvector('english'::regconfig, (((((((COALESCE(name, ''::character varying))::text || ' '::text) || (COALESCE(iata_code, ''::character varying))::text) || ' '::text) || (COALESCE(icao_code, ''::character varying))::text) || ' '::text) || (COALESCE(municipality, ''::character varying))::text)));


--
-- Name: idx_airports_type; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_type ON public.airports_old USING btree (type);


--
-- Name: idx_airports_type_country; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_type_country ON public.airports USING btree (type, iso_country);


--
-- Name: idx_airports_type_name; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_airports_type_name ON public.airports USING btree (type, name);


--
-- Name: idx_comments_airport; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_comments_airport ON public.airport_comments USING btree (airport_ref);


--
-- Name: idx_comments_date; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_comments_date ON public.airport_comments USING btree (date DESC);


--
-- Name: idx_countries_continent; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_countries_continent ON public.countries USING btree (continent);


--
-- Name: idx_countries_iso; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_countries_iso ON public.countries USING btree (iso_code);


--
-- Name: idx_frequencies_airport; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_frequencies_airport ON public.airport_frequencies USING btree (airport_ref);


--
-- Name: idx_frequencies_ident; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_frequencies_ident ON public.airport_frequencies USING btree (airport_ident);


--
-- Name: idx_frequencies_type; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_frequencies_type ON public.airport_frequencies USING btree (type);


--
-- Name: idx_mv_large_lat_lon; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_mv_large_lat_lon ON public.mv_large_airports USING btree (latitude_deg, longitude_deg);


--
-- Name: idx_mv_major_lat_lon; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_mv_major_lat_lon ON public.mv_major_airports USING btree (latitude_deg, longitude_deg);


--
-- Name: idx_regions_code; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_regions_code ON public.regions USING btree (code);


--
-- Name: idx_regions_country; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_regions_country ON public.regions USING btree (iso_country);


--
-- Name: idx_route_aircraft_aircraft; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_route_aircraft_aircraft ON public.route_aircraft USING btree (aircraft_id);


--
-- Name: idx_route_aircraft_route; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_route_aircraft_route ON public.route_aircraft USING btree (route_id);


--
-- Name: idx_routes_airline; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_routes_airline ON public.routes USING btree (airline_id);


--
-- Name: idx_routes_codes; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_routes_codes ON public.routes USING btree (airline_code, source_airport_code, destination_airport_code);


--
-- Name: idx_routes_destination; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_routes_destination ON public.routes USING btree (destination_airport_id);


--
-- Name: idx_routes_source; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_routes_source ON public.routes USING btree (source_airport_id);


--
-- Name: idx_routes_stops; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_routes_stops ON public.routes USING btree (stops);


--
-- Name: idx_runways_airport; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_runways_airport ON public.runways USING btree (airport_ref);


--
-- Name: idx_runways_closed; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_runways_closed ON public.runways USING btree (closed) WHERE (closed = false);


--
-- Name: idx_runways_ident; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_runways_ident ON public.runways USING btree (airport_ident);


--
-- Name: idx_runways_surface; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_runways_surface ON public.runways USING btree (surface);


--
-- Name: idx_waypoints_country; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_waypoints_country ON public.waypoints USING btree (country_code);


--
-- Name: idx_waypoints_ident; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_waypoints_ident ON public.waypoints USING btree (ident);


--
-- Name: idx_waypoints_location; Type: INDEX; Schema: public; Owner: world_aviation_user
--

CREATE INDEX idx_waypoints_location ON public.waypoints USING gist (point((longitude)::double precision, (latitude)::double precision));


--
-- Name: airlines airlines_country_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airlines
    ADD CONSTRAINT airlines_country_fkey FOREIGN KEY (country) REFERENCES public.countries(iso_code);


--
-- Name: airport_comments airport_comments_airport_ident_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_comments
    ADD CONSTRAINT airport_comments_airport_ident_fkey FOREIGN KEY (airport_ident) REFERENCES public.airports_old(ident) ON DELETE CASCADE;


--
-- Name: airport_comments airport_comments_airport_ref_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_comments
    ADD CONSTRAINT airport_comments_airport_ref_fkey FOREIGN KEY (airport_ref) REFERENCES public.airports_old(id) ON DELETE CASCADE;


--
-- Name: airport_frequencies airport_frequencies_airport_ident_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_frequencies
    ADD CONSTRAINT airport_frequencies_airport_ident_fkey FOREIGN KEY (airport_ident) REFERENCES public.airports_old(ident) ON DELETE CASCADE;


--
-- Name: airport_frequencies airport_frequencies_airport_ref_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airport_frequencies
    ADD CONSTRAINT airport_frequencies_airport_ref_fkey FOREIGN KEY (airport_ref) REFERENCES public.airports_old(id) ON DELETE CASCADE;


--
-- Name: airports_old airports_iso_country_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_iso_country_fkey FOREIGN KEY (iso_country) REFERENCES public.countries(iso_code);


--
-- Name: airports_old airports_iso_region_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.airports_old
    ADD CONSTRAINT airports_iso_region_fkey FOREIGN KEY (iso_region) REFERENCES public.regions(code);


--
-- Name: navaids navaids_associated_airport_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.navaids
    ADD CONSTRAINT navaids_associated_airport_fkey FOREIGN KEY (associated_airport) REFERENCES public.airports_old(ident) ON DELETE SET NULL;


--
-- Name: navaids navaids_iso_country_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.navaids
    ADD CONSTRAINT navaids_iso_country_fkey FOREIGN KEY (iso_country) REFERENCES public.countries(iso_code);


--
-- Name: regions regions_iso_country_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.regions
    ADD CONSTRAINT regions_iso_country_fkey FOREIGN KEY (iso_country) REFERENCES public.countries(iso_code) ON DELETE CASCADE;


--
-- Name: route_aircraft route_aircraft_aircraft_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.route_aircraft
    ADD CONSTRAINT route_aircraft_aircraft_id_fkey FOREIGN KEY (aircraft_id) REFERENCES public.aircraft(id) ON DELETE CASCADE;


--
-- Name: route_aircraft route_aircraft_route_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.route_aircraft
    ADD CONSTRAINT route_aircraft_route_id_fkey FOREIGN KEY (route_id) REFERENCES public.routes(id) ON DELETE CASCADE;


--
-- Name: routes routes_airline_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.routes
    ADD CONSTRAINT routes_airline_id_fkey FOREIGN KEY (airline_id) REFERENCES public.airlines(id) ON DELETE CASCADE;


--
-- Name: routes routes_destination_airport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.routes
    ADD CONSTRAINT routes_destination_airport_id_fkey FOREIGN KEY (destination_airport_id) REFERENCES public.airports_old(id) ON DELETE CASCADE;


--
-- Name: routes routes_source_airport_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.routes
    ADD CONSTRAINT routes_source_airport_id_fkey FOREIGN KEY (source_airport_id) REFERENCES public.airports_old(id) ON DELETE CASCADE;


--
-- Name: runways runways_airport_ident_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.runways
    ADD CONSTRAINT runways_airport_ident_fkey FOREIGN KEY (airport_ident) REFERENCES public.airports_old(ident) ON DELETE CASCADE;


--
-- Name: runways runways_airport_ref_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.runways
    ADD CONSTRAINT runways_airport_ref_fkey FOREIGN KEY (airport_ref) REFERENCES public.airports_old(id) ON DELETE CASCADE;


--
-- Name: waypoints waypoints_country_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: world_aviation_user
--

ALTER TABLE ONLY public.waypoints
    ADD CONSTRAINT waypoints_country_code_fkey FOREIGN KEY (country_code) REFERENCES public.countries(iso_code);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT ALL ON SCHEMA public TO world_aviation_user;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,UPDATE ON TABLES TO world_aviation_user;


--
-- PostgreSQL database dump complete
--

\unrestrict 0J8iBtL7fJp2hc7Yj67S5tMQBTOe6dC0rdKkbx0ZoU7wa0XWSSbAl8MJWh2w3Qn

