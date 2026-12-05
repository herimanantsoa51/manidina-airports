#!/usr/bin/env python3
import collections
import csv
import io
import pathlib
import re
import subprocess
import sys
import unicodedata

ROOT = pathlib.Path('/home/ubuntu/projects/manidina-airports-deploy-20261205')
DATA = ROOT / 'datasetAviation'
CONTAINER = 'dokku.postgres.manidina-airports-db'
DB = 'manidina_airports_db'


def clean(value):
    value = (value or '').strip()
    if value in ('', '\\N', 'N/A'):
        return None
    return value


def trunc(value, limit):
    value = clean(value)
    return value[:limit] if value else None


def integer(value):
    value = clean(value)
    if value is None:
        return None
    try:
        return int(float(value))
    except ValueError:
        return None


def decimal(value):
    value = clean(value)
    if value is None:
        return None
    try:
        float(value)
    except ValueError:
        return None
    return value


def boolean(value, true_values=('1', 'true', 'yes', 'y')):
    value = clean(value)
    if value is None:
        return None
    return 'true' if value.lower() in true_values else 'false'


def read_csv(path):
    with path.open(newline='', encoding='utf-8-sig') as handle:
        return list(csv.DictReader(handle))


def psql(sql=None, stdin_text=None):
    command = [
        'docker', 'exec', '-i', CONTAINER,
        'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', DB,
    ]
    if sql:
        command.extend(['-c', sql])
    result = subprocess.run(
        command,
        input=stdin_text,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode:
        sys.stderr.write(result.stdout)
        sys.stderr.write(result.stderr)
        raise SystemExit(f'psql failed with exit code {result.returncode}')
    return result.stdout


def copy_rows(table, columns, rows):
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator='\n')
    for row in rows:
        writer.writerow(['' if row.get(column) is None else row.get(column) for column in columns])
    sql = f"COPY {table} ({', '.join(columns)}) FROM STDIN WITH (FORMAT csv, NULL '')"
    psql(sql, buffer.getvalue())
    print(f'{table}: {len(rows)} rows', flush=True)



def coordinate(value, limit):
    value = clean(value)
    if value is None:
        return None
    try:
        number = float(value)
    except ValueError:
        return None
    if abs(number) <= limit:
        return value
    sign = -1 if number < 0 else 1
    digits = str(abs(int(number)))
    width = 6 if limit == 90 else 7
    digits = digits.zfill(width)
    degrees = int(digits[:-4])
    minutes = int(digits[-4:-2])
    seconds = int(digits[-2:])
    if degrees > limit or minutes >= 60 or seconds >= 60:
        return None
    return str(sign * (degrees + minutes / 60 + seconds / 3600))

def normalize_name(value):
    value = unicodedata.normalize('NFKD', value or '').encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', ' ', value.lower()).strip()


countries_raw = read_csv(DATA / 'AirportWithRunway/countries.csv')
regions_raw = read_csv(DATA / 'AirportWithRunway/regions.csv')
airports_raw = read_csv(DATA / 'AirportWithRunway/airports.csv')
runways_raw = read_csv(DATA / 'AirportWithRunway/runways.csv')
frequencies_raw = read_csv(DATA / 'AirportWithRunway/airport-frequencies.csv')
navaids_raw = read_csv(DATA / 'AirportWithRunway/navaids.csv')
comments_raw = read_csv(DATA / 'AirportWithRunway/airport-comments.csv')
airlines_raw = read_csv(DATA / 'AirportRo/airlines.csv')
routes_raw = read_csv(DATA / 'AirportRo/routes.csv')
of_airports_raw = read_csv(DATA / 'AirportRo/airports.csv')
aircraft_raw = read_csv(DATA / 'AirportRo/airplanes.csv')
waypoints_raw = read_csv(DATA / 'Global-Aviation-Waypoints-main/global_aviation_waypoints.csv')

countries = []
country_by_code = {}
country_by_name = {}
for row in countries_raw:
    item = {
        'id': integer(row['id']),
        'iso_code': clean(row['code']),
        'name': trunc(row['name'], 255),
        'continent': clean(row['continent']),
        'wikipedia_link': clean(row['wikipedia_link']),
        'keywords': clean(row['keywords']),
        'dafif_code': None,
    }
    countries.append(item)
    country_by_code[item['iso_code']] = item
    country_by_name[normalize_name(item['name'])] = item['iso_code']

if 'AN' not in country_by_code:
    item = {
        'id': max(row['id'] for row in countries) + 1,
        'iso_code': 'AN',
        'name': 'Netherlands Antilles',
        'continent': 'NA',
        'wikipedia_link': 'https://en.wikipedia.org/wiki/Netherlands_Antilles',
        'keywords': 'Airports in Netherlands Antilles',
        'dafif_code': None,
    }
    countries.append(item)
    country_by_code['AN'] = item
    country_by_name[normalize_name(item['name'])] = 'AN'

aliases = {
    'burma': 'MM',
    'congo brazzaville': 'CG',
    'congo kinshasa': 'CD',
    'democratic peoples republic of korea': 'KP',
    'democratic republic of congo': 'CD',
    'east timor': 'TL',
    'hong kong sar of china': 'HK',
    'ivory coast': 'CI',
    'johnston atoll': 'US',
    'lao peoples democratic republic': 'LA',
    'macao': 'MO',
    'macedonia': 'MK',
    'midway islands': 'US',
    'netherland': 'NL',
    'palestine': 'PS',
    'republic of korea': 'KR',
    'russian federation': 'RU',
    'saint helena': 'SH',
    'somali republic': 'SO',
    'svalbard': 'SJ',
    'swaziland': 'SZ',
    'syrian arab republic': 'SY',
    'virgin islands': 'VI',
    'wake island': 'US',
    'west bank': 'PS',
    'western sahara': 'EH',
}
for name, code in aliases.items():
    if code in country_by_code:
        country_by_name[name] = code


def country_code(name):
    return country_by_name.get(normalize_name(clean(name) or ''))


regions = [{
    'id': integer(row['id']),
    'code': trunc(row['code'], 10),
    'local_code': trunc(row['local_code'], 10),
    'name': trunc(row['name'], 255),
    'continent': clean(row['continent']),
    'iso_country': clean(row['iso_country']),
    'wikipedia_link': clean(row['wikipedia_link']),
    'keywords': clean(row['keywords']),
} for row in regions_raw]

airports = []
airport_by_id = {}
airport_by_ident = {}
airport_by_icao = {}
airports_by_iata = collections.defaultdict(list)
for row in airports_raw:
    airport_type = clean(row['type'])
    if airport_type == 'closed':
        airport_type = 'closed_airport'
    item = {
        'id': integer(row['id']),
        'ident': trunc(row['ident'], 10),
        'iata_code': trunc(row['iata_code'], 3),
        'icao_code': trunc(row['icao_code'], 4),
        'gps_code': trunc(row['gps_code'], 10),
        'local_code': trunc(row['local_code'], 10),
        'openflights_id': None,
        'type': airport_type,
        'name': trunc(row['name'], 255),
        'municipality': trunc(row['municipality'], 255),
        'latitude_deg': decimal(row['latitude_deg']),
        'longitude_deg': decimal(row['longitude_deg']),
        'elevation_ft': integer(row['elevation_ft']),
        'continent': clean(row['continent']),
        'iso_country': clean(row['iso_country']),
        'iso_region': trunc(row['iso_region'], 10),
        'scheduled_service': boolean(row['scheduled_service']),
        'timezone_offset': None,
        'dst': None,
        'tz_database': None,
        'home_link': clean(row['home_link']),
        'wikipedia_link': clean(row['wikipedia_link']),
        'keywords': clean(row['keywords']),
        'source': 'OurAirports',
    }
    airports.append(item)
    airport_by_id[item['id']] = item
    airport_by_ident[item['ident']] = item
    if item['icao_code']:
        airport_by_icao[item['icao_code']] = item
    if item['iata_code']:
        airports_by_iata[item['iata_code']].append(item)

# Merge OpenFlights airports. Exact ICAO wins, then ident, then a unique IATA.
of_airport_map = {}
claimed_airport_ids = set()
unmatched_of = []
for pass_number in range(3):
    for row in of_airports_raw:
        of_id = integer(row[' Airport ID'])
        if of_id in of_airport_map:
            continue
        iata = trunc(row['IATA'], 3)
        icao = trunc(row['ICAO'], 4)
        match = None
        if pass_number == 0 and icao:
            match = airport_by_icao.get(icao)
        elif pass_number == 1 and icao:
            match = airport_by_ident.get(icao)
        elif pass_number == 2 and iata and len(airports_by_iata.get(iata, [])) == 1:
            match = airports_by_iata[iata][0]
        if match:
            of_airport_map[of_id] = match['id']
            if match['id'] not in claimed_airport_ids:
                claimed_airport_ids.add(match['id'])
                match['openflights_id'] = of_id
                match['timezone_offset'] = decimal(row['Timezone'])
                dst = clean(row['DST'])
                match['dst'] = dst if dst in ('E', 'A', 'S', 'O', 'Z', 'N', 'U') else None
                match['tz_database'] = trunc(row['Tz database time zone'], 50)
                if not match['municipality']:
                    match['municipality'] = trunc(row['City'], 255)
                if not match['iata_code']:
                    match['iata_code'] = iata
                if not match['icao_code'] and icao and icao not in airport_by_icao:
                    match['icao_code'] = icao
                    airport_by_icao[icao] = match

next_airport_id = max(airport_by_id) + 1
for row in of_airports_raw:
    of_id = integer(row[' Airport ID'])
    if of_id in of_airport_map:
        continue
    iso_country = country_code(row['Country'])
    if not iso_country:
        unmatched_of.append(row)
        continue
    iata = trunc(row['IATA'], 3)
    icao = trunc(row['ICAO'], 4)
    ident = icao or iata or f'OF{of_id}'
    if ident in airport_by_ident:
        ident = f'OF{of_id}'
    if icao in airport_by_icao:
        icao = None
    dst = clean(row['DST'])
    item = {
        'id': next_airport_id,
        'ident': ident[:10],
        'iata_code': iata,
        'icao_code': icao,
        'gps_code': icao,
        'local_code': None,
        'openflights_id': of_id,
        'type': 'medium_airport',
        'name': trunc(row['Name'], 255),
        'municipality': trunc(row['City'], 255),
        'latitude_deg': decimal(row['Latitude']),
        'longitude_deg': decimal(row['Longitude']),
        'elevation_ft': integer(row['Altitude']),
        'continent': country_by_code[iso_country]['continent'],
        'iso_country': iso_country,
        'iso_region': None,
        'scheduled_service': 'true',
        'timezone_offset': decimal(row['Timezone']),
        'dst': dst if dst in ('E', 'A', 'S', 'O', 'Z', 'N', 'U') else None,
        'tz_database': trunc(row['Tz database time zone'], 50),
        'home_link': None,
        'wikipedia_link': None,
        'keywords': None,
        'source': 'OpenFlights',
    }
    next_airport_id += 1
    airports.append(item)
    airport_by_id[item['id']] = item
    airport_by_ident[item['ident']] = item
    if item['icao_code']:
        airport_by_icao[item['icao_code']] = item
    if item['iata_code']:
        airports_by_iata[item['iata_code']].append(item)
    of_airport_map[of_id] = item['id']

print(f'OpenFlights airports mapped: {len(of_airport_map)}, unmatched: {len(unmatched_of)}', flush=True)

runways = [{
    'id': integer(row['id']),
    'airport_ref': integer(row['airport_ref']),
    'airport_ident': trunc(row['airport_ident'], 10),
    'length_ft': integer(row['length_ft']),
    'width_ft': integer(row['width_ft']),
    'surface': trunc(row['surface'], 50),
    'lighted': boolean(row['lighted']),
    'closed': boolean(row['closed']),
    'le_ident': trunc(row['le_ident'], 10),
    'le_latitude_deg': decimal(row['le_latitude_deg']),
    'le_longitude_deg': decimal(row['le_longitude_deg']),
    'le_elevation_ft': integer(row['le_elevation_ft']),
    'le_heading_degt': decimal(row['le_heading_degT']),
    'le_displaced_threshold_ft': integer(row['le_displaced_threshold_ft']),
    'he_ident': trunc(row['he_ident'], 10),
    'he_latitude_deg': decimal(row['he_latitude_deg']),
    'he_longitude_deg': decimal(row['he_longitude_deg']),
    'he_elevation_ft': integer(row['he_elevation_ft']),
    'he_heading_degt': decimal(row['he_heading_degT']),
    'he_displaced_threshold_ft': integer(row['he_displaced_threshold_ft']),
} for row in runways_raw]

frequencies = [{
    'id': integer(row['id']),
    'airport_ref': integer(row['airport_ref']),
    'airport_ident': trunc(row['airport_ident'], 10),
    'type': trunc(row['type'], 20),
    'description': trunc(row['description'], 255),
    'frequency_mhz': decimal(row['frequency_mhz']),
} for row in frequencies_raw]

navaids = []
for row in navaids_raw:
    usage = clean(row['usageType'])
    if usage == 'TERMINAL':
        usage = 'TERM'
    if usage not in ('HI', 'LO', 'BOTH', 'TERM', 'RNAV'):
        usage = None
    power = clean(row['power'])
    if power not in ('HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'):
        power = None
    associated = trunc(row['associated_airport'], 10)
    if associated not in airport_by_ident:
        associated = None
    navaids.append({
        'id': integer(row['id']),
        'filename': trunc(row['filename'], 255),
        'ident': trunc(row['ident'], 10),
        'name': trunc(row['name'], 255),
        'type': clean(row['type']),
        'frequency_khz': integer(row['frequency_khz']),
        'dme_frequency_khz': integer(row['dme_frequency_khz']),
        'dme_channel': trunc(row['dme_channel'], 10),
        'latitude_deg': decimal(row['latitude_deg']),
        'longitude_deg': decimal(row['longitude_deg']),
        'elevation_ft': integer(row['elevation_ft']),
        'iso_country': clean(row['iso_country']),
        'dme_latitude_deg': decimal(row['dme_latitude_deg']),
        'dme_longitude_deg': decimal(row['dme_longitude_deg']),
        'dme_elevation_ft': integer(row['dme_elevation_ft']),
        'slaved_variation_deg': decimal(row['slaved_variation_deg']),
        'magnetic_variation_deg': decimal(row['magnetic_variation_deg']),
        'usage_type': usage,
        'power': power,
        'associated_airport': associated,
    })

waypoints = []
for index, row in enumerate(waypoints_raw, start=1):
    code = clean(row['COUNTRY_CODE'])
    if code not in country_by_code:
        continue
    latitude = coordinate(row['LATITUDE'], 90)
    longitude = coordinate(row['LONGITUDE'], 180)
    if latitude is None or longitude is None:
        continue
    waypoints.append({
        'id': index,
        'country_code': code,
        'country_name': trunc(row['COUNTRY_NAME'], 255),
        'ident': trunc(row['IDENT'], 10),
        'latitude': latitude,
        'longitude': longitude,
    })

comments = []
for row in comments_raw:
    airport_ref = integer(row[' "airportRef"'])
    airport_ident = trunc(row[' "airportIdent"'], 10)
    if airport_ref not in airport_by_id or airport_ident not in airport_by_ident:
        continue
    comments.append({
        'id': integer(row['id']),
        'thread_ref': integer(row[' "threadRef"']),
        'airport_ref': airport_ref,
        'airport_ident': airport_ident,
        'date': clean(row[' "date"']),
        'member_nickname': trunc(row[' "memberNickname"'], 100),
        'subject': trunc(row[' "subject"'], 500),
        'body': clean(row[' "body"']),
    })

airlines = []
airline_map = {}
seen_airline_icao = set()
for index, row in enumerate(airlines_raw, start=1):
    iata = clean(row['IATA'])
    if not iata or len(iata) != 2 or iata == '-':
        iata = None
    icao = clean(row['ICAO'])
    if not icao or len(icao) != 3 or icao in seen_airline_icao:
        icao = None
    else:
        seen_airline_icao.add(icao)
    item = {
        'id': index,
        'openflights_id': integer(row['Airline ID']),
        'name': trunc(row['Name'], 255),
        'alias': trunc(row['Alias'], 255),
        'iata_code': iata,
        'icao_code': icao,
        'callsign': trunc(row['Callsign'], 100),
        'country': country_code(row['Country']),
        'active': boolean(row['Active']),
    }
    airlines.append(item)
    if item['openflights_id'] is not None:
        airline_map[item['openflights_id']] = item['id']

aircraft = []
aircraft_by_iata = {}
seen_aircraft_iata = set()
seen_aircraft_icao = set()
for index, row in enumerate(aircraft_raw, start=1):
    iata = trunc(row['IATA code'], 3)
    if iata in seen_aircraft_iata:
        iata = None
    elif iata:
        seen_aircraft_iata.add(iata)
    icao = trunc(row['ICAO code'], 4)
    if icao in seen_aircraft_icao:
        icao = None
    elif icao:
        seen_aircraft_icao.add(icao)
    item = {
        'id': index,
        'name': trunc(row['Name'], 255),
        'iata_code': iata,
        'icao_code': icao,
    }
    aircraft.append(item)
    if iata:
        aircraft_by_iata[iata] = item['id']

# Preserve equipment codes that are absent from the aircraft reference file.
next_aircraft_id = len(aircraft) + 1
for row in routes_raw:
    for code in (clean(row['Equipment']) or '').split():
        code = code[:3]
        if code and code not in aircraft_by_iata:
            item = {'id': next_aircraft_id, 'name': code, 'iata_code': code, 'icao_code': None}
            next_aircraft_id += 1
            aircraft.append(item)
            aircraft_by_iata[code] = item['id']


def route_airport_id(of_id_value, code_value):
    of_id = integer(of_id_value)
    if of_id in of_airport_map:
        return of_airport_map[of_id]
    code = trunc(code_value, 3)
    candidates = airports_by_iata.get(code, [])
    if len(candidates) == 1:
        return candidates[0]['id']
    return None


routes = []
route_aircraft = []
skipped_routes = 0
for row in routes_raw:
    source_id = route_airport_id(row['Source airport ID'], row['Source airport'])
    destination_id = route_airport_id(row['Destination airport ID'], row['Destination airport'])
    if not source_id or not destination_id or source_id == destination_id:
        skipped_routes += 1
        continue
    route_id = len(routes) + 1
    airline_of_id = integer(row['Airline ID'])
    routes.append({
        'id': route_id,
        'airline_code': trunc(row['Airline'], 3),
        'airline_id': airline_map.get(airline_of_id),
        'source_airport_code': trunc(row['Source airport'], 4),
        'source_airport_id': source_id,
        'destination_airport_code': trunc(row['Destination airport'], 4),
        'destination_airport_id': destination_id,
        'codeshare': boolean(row['Codeshare']),
        'stops': integer(row['Stops']) or 0,
    })
    seen_equipment = set()
    for code in (clean(row['Equipment']) or '').split():
        aircraft_id = aircraft_by_iata.get(code[:3])
        if aircraft_id and aircraft_id not in seen_equipment:
            seen_equipment.add(aircraft_id)
            route_aircraft.append({'route_id': route_id, 'aircraft_id': aircraft_id})

print(f'routes kept: {len(routes)}, skipped: {skipped_routes}', flush=True)

print('Creating schema...', flush=True)
psql(stdin_text=(ROOT / 'schema.sql').read_text(encoding='utf-8'))

copy_rows('countries', ['id', 'iso_code', 'name', 'continent', 'wikipedia_link', 'keywords', 'dafif_code'], countries)
copy_rows('regions', ['id', 'code', 'local_code', 'name', 'continent', 'iso_country', 'wikipedia_link', 'keywords'], regions)
copy_rows('airports', [
    'id', 'ident', 'iata_code', 'icao_code', 'gps_code', 'local_code', 'openflights_id',
    'type', 'name', 'municipality', 'latitude_deg', 'longitude_deg', 'elevation_ft',
    'continent', 'iso_country', 'iso_region', 'scheduled_service', 'timezone_offset',
    'dst', 'tz_database', 'home_link', 'wikipedia_link', 'keywords', 'source',
], airports)
copy_rows('runways', [
    'id', 'airport_ref', 'airport_ident', 'length_ft', 'width_ft', 'surface', 'lighted',
    'closed', 'le_ident', 'le_latitude_deg', 'le_longitude_deg', 'le_elevation_ft',
    'le_heading_degt', 'le_displaced_threshold_ft', 'he_ident', 'he_latitude_deg',
    'he_longitude_deg', 'he_elevation_ft', 'he_heading_degt', 'he_displaced_threshold_ft',
], runways)
copy_rows('airport_frequencies', ['id', 'airport_ref', 'airport_ident', 'type', 'description', 'frequency_mhz'], frequencies)
copy_rows('navaids', [
    'id', 'filename', 'ident', 'name', 'type', 'frequency_khz', 'dme_frequency_khz',
    'dme_channel', 'latitude_deg', 'longitude_deg', 'elevation_ft', 'iso_country',
    'dme_latitude_deg', 'dme_longitude_deg', 'dme_elevation_ft', 'slaved_variation_deg',
    'magnetic_variation_deg', 'usage_type', 'power', 'associated_airport',
], navaids)
copy_rows('waypoints', ['id', 'country_code', 'country_name', 'ident', 'latitude', 'longitude'], waypoints)
copy_rows('airport_comments', ['id', 'thread_ref', 'airport_ref', 'airport_ident', 'date', 'member_nickname', 'subject', 'body'], comments)
copy_rows('airlines', ['id', 'openflights_id', 'name', 'alias', 'iata_code', 'icao_code', 'callsign', 'country', 'active'], airlines)
copy_rows('aircraft', ['id', 'name', 'iata_code', 'icao_code'], aircraft)
copy_rows('routes', [
    'id', 'airline_code', 'airline_id', 'source_airport_code', 'source_airport_id',
    'destination_airport_code', 'destination_airport_id', 'codeshare', 'stops',
], routes)
copy_rows('route_aircraft', ['route_id', 'aircraft_id'], route_aircraft)

sequence_sql = """
SELECT setval(pg_get_serial_sequence('countries', 'id'), COALESCE((SELECT MAX(id) FROM countries), 1));
SELECT setval(pg_get_serial_sequence('regions', 'id'), COALESCE((SELECT MAX(id) FROM regions), 1));
SELECT setval(pg_get_serial_sequence('airports', 'id'), COALESCE((SELECT MAX(id) FROM airports), 1));
SELECT setval(pg_get_serial_sequence('runways', 'id'), COALESCE((SELECT MAX(id) FROM runways), 1));
SELECT setval(pg_get_serial_sequence('airport_frequencies', 'id'), COALESCE((SELECT MAX(id) FROM airport_frequencies), 1));
SELECT setval(pg_get_serial_sequence('navaids', 'id'), COALESCE((SELECT MAX(id) FROM navaids), 1));
SELECT setval(pg_get_serial_sequence('waypoints', 'id'), COALESCE((SELECT MAX(id) FROM waypoints), 1));
SELECT setval(pg_get_serial_sequence('airport_comments', 'id'), COALESCE((SELECT MAX(id) FROM airport_comments), 1));
SELECT setval(pg_get_serial_sequence('airlines', 'id'), COALESCE((SELECT MAX(id) FROM airlines), 1));
SELECT setval(pg_get_serial_sequence('aircraft', 'id'), COALESCE((SELECT MAX(id) FROM aircraft), 1));
SELECT setval(pg_get_serial_sequence('routes', 'id'), COALESCE((SELECT MAX(id) FROM routes), 1));
"""
psql(stdin_text=sequence_sql)
psql(stdin_text=(ROOT / 'performance_indexes.sql').read_text(encoding='utf-8'))
print('Import complete.', flush=True)
