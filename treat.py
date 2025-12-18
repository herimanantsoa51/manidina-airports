#!/usr/bin/env python3
"""
Import des tables complexes nécessitant un traitement avec Pandas
"""

import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
import numpy as np

# Configuration connexion PostgreSQL
DB_CONFIG = {
    'dbname': 'world_aviation_db',
    'user': 'world_aviation_user',
    'password': 'world_aviation_user',
    'host': 'localhost',
    'port': 5432
}

BASE_PATH = '/home/christian/L2/database/aviation/datasetAviation/'

def clean_null_values(df):
    """Remplace les valeurs \\N par None"""
    return df.replace({'\\N': None, 'N/A': None, '': None})

def import_airlines():
    """Import des compagnies aériennes depuis OpenFlights"""
    print("📦 Import airlines...")
    
    df = pd.read_csv(
        f'{BASE_PATH}RoutesWithPlanes/airlines.dat',
        header=None,
        names=['openflights_id', 'name', 'alias', 'iata_code', 'icao_code', 'callsign', 'country', 'active'],
        na_values=['\\N', '', 'N/A']
    )
    
    # Conversion active (Y/N -> boolean)
    df['active'] = df['active'] == 'Y'
    
    # Nettoyage codes
    df['iata_code'] = df['iata_code'].replace('-', None)
    df['icao_code'] = df['icao_code'].replace('-', None)
    
    # Insertion
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    execute_values(
        cur,
        """
        INSERT INTO airlines (openflights_id, name, alias, iata_code, icao_code, callsign, country, active)
        VALUES %s
        ON CONFLICT (openflights_id) DO NOTHING
        """,
        df.values.tolist()
    )
    
    conn.commit()
    cur.close()
    conn.close()
    
    print(f"✅ {len(df)} compagnies aériennes importées")

def import_routes():
    """Import des routes avec mapping des aéroports et association aux avions"""
    print("📦 Import des routes...")

    # Lecture du CSV routes.dat
    df_routes = pd.read_csv(
        f'{BASE_PATH}RoutesWithPlanes/routes.dat',
        header=None,
        names=[
            'airline_code', 'airline_openflights_id', 
            'source_airport_code', 'source_airport_openflights_id',
            'destination_airport_code', 'destination_airport_openflights_id',
            'codeshare', 'stops', 'equipment'
        ],
        na_values=['\\N', '']
    )

    # Conversion codeshare en bool et stops en int
    df_routes['codeshare'] = df_routes['codeshare'] == 'Y'
    df_routes['stops'] = df_routes['stops'].fillna(0).astype(int)

    # Connexion PostgreSQL
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    # Mapping OpenFlights ID -> notre ID pour airports
    cur.execute("SELECT id, openflights_id FROM airports WHERE openflights_id IS NOT NULL")
    airport_mapping = {of_id: id for id, of_id in cur.fetchall()}

    # Mapping OpenFlights ID -> notre ID pour airlines
    cur.execute("SELECT id, openflights_id FROM airlines WHERE openflights_id IS NOT NULL")
    airline_mapping = {of_id: id for id, of_id in cur.fetchall()}

    # Application des mappings
    df_routes['airline_id'] = df_routes['airline_openflights_id'].map(airline_mapping)
    df_routes['source_airport_id'] = df_routes['source_airport_openflights_id'].map(airport_mapping)
    df_routes['destination_airport_id'] = df_routes['destination_airport_openflights_id'].map(airport_mapping)

    # Filtre uniquement les routes avec aéroports valides
    df_valid = df_routes.dropna(subset=['source_airport_id', 'destination_airport_id']).reset_index(drop=True)
    print(f"⚠️  Routes filtrées : {len(df_routes)} -> {len(df_valid)} (aéroports trouvés)")

    # Insertion routes
    route_data = df_valid[[
        'airline_code', 'airline_id', 
        'source_airport_code', 'source_airport_id',
        'destination_airport_code', 'destination_airport_id',
        'codeshare', 'stops'
    ]].values.tolist()

    execute_values(
        cur,
        """
        INSERT INTO routes (
            airline_code, airline_id,
            source_airport_code, source_airport_id,
            destination_airport_code, destination_airport_id,
            codeshare, stops
        )
        VALUES %s
        RETURNING id
        """,
        route_data
    )

    # Récupération des IDs générés pour chaque ligne
    route_ids = [row[0] for row in cur.fetchall()]
    df_valid['route_id'] = route_ids  # Associe route_id directement à chaque ligne

    # Mapping avions
    cur.execute("SELECT id, iata_code FROM aircraft WHERE iata_code IS NOT NULL")
    aircraft_mapping = {code: id for id, code in cur.fetchall()}

    # Création des associations route ↔ avions
    route_aircraft_data = []
    for _, row in df_valid.iterrows():
        if pd.notna(row['equipment']):
            equipment_codes = str(row['equipment']).split()
            for aircraft_code in equipment_codes:
                aircraft_id = aircraft_mapping.get(aircraft_code)
                if aircraft_id:
                    route_aircraft_data.append((row['route_id'], aircraft_id))

    # Insertion route_aircraft
    if route_aircraft_data:
        execute_values(
            cur,
            "INSERT INTO route_aircraft (route_id, aircraft_id) VALUES %s ON CONFLICT DO NOTHING",
            route_aircraft_data
        )

    conn.commit()
    cur.close()
    conn.close()

    print(f"✅ {len(route_ids)} routes importées avec {len(route_aircraft_data)} associations avions")


def import_waypoints():
    """Import waypoints"""
    print("📦 Import waypoints...")
    
    df = pd.read_csv(f'{BASE_PATH}Global-Aviation-Waypoints-main/global_aviation_waypoints.csv')
    
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    execute_values(
        cur,
        """
        INSERT INTO waypoints (country_code, country_name, ident, latitude, longitude)
        VALUES %s
        ON CONFLICT (country_code, ident) DO NOTHING
        """,
        df[['COUNTRY_CODE', 'COUNTRY_NAME', 'IDENT', 'LATITUDE', 'LONGITUDE']].values.tolist()
    )
    
    conn.commit()
    cur.close()
    conn.close()
    
    print(f"✅ {len(df)} waypoints importés")

def import_passengers():
    """Import passengers avec mapping aéroports"""
    print("📦 Import passengers...")
    
    df = pd.read_csv(f'{BASE_PATH}passenger/Airline Dataset.csv')
    
    # Conversion date
    df['Departure Date'] = pd.to_datetime(df['Departure Date'], format='%m/%d/%Y', errors='coerce')
    
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    # Mapping des aéroports par nom
    cur.execute("SELECT id, name FROM airports")
    airport_name_mapping = {name.lower(): id for id, name in cur.fetchall()}
    
    df['airport_id'] = df['Airport Name'].str.lower().map(airport_name_mapping)
    
    passenger_data = df[[
        'Passenger ID', 'First Name', 'Last Name', 'Gender', 'Age', 'Nationality',
        'airport_id', 'Airport Name', 'Airport Country Code', 'Country Name',
        'Airport Continent', 'Continents', 'Departure Date', 'Arrival Airport',
        'Pilot Name', 'Flight Status'
    ]].values.tolist()
    
    execute_values(
        cur,
        """
        INSERT INTO passengers (
            passenger_id, first_name, last_name, gender, age, nationality,
            airport_id, airport_name, airport_country_code, country_name,
            airport_continent, continents, departure_date, arrival_airport,
            pilot_name, flight_status
        ) VALUES %s
        ON CONFLICT (passenger_id) DO NOTHING
        """,
        passenger_data
    )
    
    conn.commit()
    cur.close()
    conn.close()
    
    print(f"✅ {len(df)} passagers importés")

def add_openflights_ids():
    """Ajoute les IDs OpenFlights aux aéroports existants"""
    print("📦 Ajout des OpenFlights IDs aux aéroports...")
    
    df_of = pd.read_csv(
        f'{BASE_PATH}RoutesWithPlanes/airports.dat',
        header=None,
        names=['openflights_id', 'name', 'city', 'country', 'iata', 'icao',
               'lat', 'lon', 'alt', 'tz_offset', 'dst', 'tz_db', 'type', 'source'],
        na_values=['\\N']
    )
    
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    
    updated = 0
    for _, row in df_of.iterrows():
        icao = str(row['icao']).strip().upper() if pd.notna(row['icao']) else None
        iata = str(row['iata']).strip().upper() if pd.notna(row['iata']) else None
        
        if icao:
            cur.execute(
                "UPDATE airports SET openflights_id = %s WHERE UPPER(TRIM(icao_code)) = %s AND openflights_id IS NULL",
                (row['openflights_id'], icao)
            )
            updated += cur.rowcount
        elif iata:
            cur.execute(
                "UPDATE airports SET openflights_id = %s WHERE UPPER(TRIM(iata_code)) = %s AND openflights_id IS NULL",
                (row['openflights_id'], iata)
            )
            updated += cur.rowcount
    
    conn.commit()
    cur.close()
    conn.close()
    
    print(f"✅ {updated} aéroports mis à jour avec OpenFlights ID")


if __name__ == '__main__':
    print("🚀 Début de l'import des données complexes\n")
    
    try:
        # Ordre important!
        add_openflights_ids()  # D'abord mapper les aéroports
        # import_airlines()
        # import_routes()
        # import_waypoints()
        # import_passengers()
        
        print("\n✅ Import terminé avec succès!")
        
    except Exception as e:
        print(f"\n❌ Erreur : {e}")
        import traceback
        traceback.print_exc()