package com.airport.repositories;
import com.airport.models.Airport;
import org.slf4j.LoggerFactory;
import org.slf4j.Logger;
import java.sql.*;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;

import com.airport.config.DatabaseConfig;
public class AirportRepository {
    private static final Logger log = LoggerFactory.getLogger(AirportRepository.class);

    public List<Airport> findAirports(String type, String continent, String country,
        String region, Boolean scheduled, 
        Integer minElevation, Integer maxElevation,
        Integer minRunways, Integer maxRunways,
        Integer minRunwayLength, Integer maxRunwayLength,
        Integer minDestinations, Integer maxDestinations,
        String sortBy, int limit, int offset) {
    
    List<Airport> airports = new ArrayList<>();
    StringBuilder sql = new StringBuilder(
        "SELECT a.id, a.ident, a.iata_code, a.icao_code, a.type, a.name, a.municipality, " +
        "a.latitude_deg, a.longitude_deg, a.elevation_ft, a.continent, a.iso_country, " +
        "a.iso_region, a.scheduled_service, a.tz_database, a.home_link, a.wikipedia_link, a.keywords, " +
        "COUNT(DISTINCT rw.id) as runway_count, " +
        "MAX(rw.length_ft) as longest_runway_length, " +
        "COUNT(DISTINCT rt.id) as destination_count " +
        "FROM airports a " +
        "LEFT JOIN runways rw ON rw.airport_ref = a.id " +
        "LEFT JOIN routes rt ON rt.source_airport_id = a.id " +
        "WHERE 1=1"
    );
    
    // Filtres de base
    if (type != null && !type.isBlank()) {
        sql.append(" AND a.type = CAST(? AS airport_type_enum)");
    }
    if (continent != null && !continent.isBlank()) {
        sql.append(" AND a.continent = CAST(? AS continent_enum)");
    }
    if (country != null && !country.isBlank()) {
        sql.append(" AND a.iso_country = ?");
    }
    if (region != null && !region.isBlank()) {
        sql.append(" AND a.iso_region = ?");
    }
    if (scheduled != null) {
        sql.append(" AND a.scheduled_service = ?");
    }
    if (minElevation != null) {
        sql.append(" AND a.elevation_ft >= ?");
    }
    if (maxElevation != null) {
        sql.append(" AND a.elevation_ft <= ?");
    }
    
    // Group by pour les aggrégations
    sql.append(" GROUP BY a.id, a.ident, a.iata_code, a.icao_code, a.type, a.name, a.municipality, ");
    sql.append("a.latitude_deg, a.longitude_deg, a.elevation_ft, a.continent, a.iso_country, ");
    sql.append("a.iso_region, a.scheduled_service, a.tz_database, a.home_link, a.wikipedia_link, a.keywords ");
    
    // Filtres après GROUP BY (HAVING clause)
    sql.append(" HAVING 1=1");
    
    if (minRunways != null) {
        sql.append(" AND COUNT(DISTINCT rw.id) >= ?");
    }
    if (maxRunways != null) {
        sql.append(" AND COUNT(DISTINCT rw.id) <= ?");
    }
    if (minRunwayLength != null) {
        sql.append(" AND MAX(rw.length_ft) >= ?");
    }
    if (maxRunwayLength != null) {
        sql.append(" AND MAX(rw.length_ft) <= ?");
    }
    if (minDestinations != null) {
        sql.append(" AND COUNT(DISTINCT rt.id) >= ?");
    }
    if (maxDestinations != null) {
        sql.append(" AND COUNT(DISTINCT rt.id) <= ?");
    }
    
    // Tri
    String validSorts = "name,ident,type,municipality,elevation_ft,continent,runway_count,longest_runway_length,destination_count";
    if (validSorts.contains(sortBy)) {
        sql.append(" ORDER BY ").append(sortBy);
    } else {
        sql.append(" ORDER BY a.name");
    }
    
    sql.append(" LIMIT ? OFFSET ?");
    
    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
        
        int paramIndex = 1;
        
        // WHERE clause parameters
        if (type != null && !type.isBlank()) stmt.setString(paramIndex++, type);
        if (continent != null && !continent.isBlank()) stmt.setString(paramIndex++, continent);
        if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
        if (region != null && !region.isBlank()) stmt.setString(paramIndex++, region);
        if (scheduled != null) stmt.setBoolean(paramIndex++, scheduled);
        if (minElevation != null) stmt.setInt(paramIndex++, minElevation);
        if (maxElevation != null) stmt.setInt(paramIndex++, maxElevation);
        
        // HAVING clause parameters
        if (minRunways != null) stmt.setInt(paramIndex++, minRunways);
        if (maxRunways != null) stmt.setInt(paramIndex++, maxRunways);
        if (minRunwayLength != null) stmt.setInt(paramIndex++, minRunwayLength);
        if (maxRunwayLength != null) stmt.setInt(paramIndex++, maxRunwayLength);
        if (minDestinations != null) stmt.setInt(paramIndex++, minDestinations);
        if (maxDestinations != null) stmt.setInt(paramIndex++, maxDestinations);
        
        stmt.setInt(paramIndex++, limit);
        stmt.setInt(paramIndex++, offset);
        
        ResultSet rs = stmt.executeQuery();
        while (rs.next()) {
            Airport airport = mapAirport(rs);
            // Ajouter les métadonnées supplémentaires
            airport.setRunwayCount(rs.getInt("runway_count"));
            airport.setLongestRunwayLength(rs.getInt("longest_runway_length"));
            airport.setDestinationCount(rs.getInt("destination_count"));
            airports.add(airport);
        }
        
    } catch (SQLException e) {
        log.error("Error finding airports", e);
        throw new RuntimeException(e);
    }
    
    return airports;
}

        // Méthode count correspondante - OPTIMISÉE POUR VOTRE SCHÉMA
        public int countAirports(String type, String continent, String country,
                String region, Boolean scheduled,
                Integer minElevation, Integer maxElevation,
                Integer minRunways, Integer maxRunways,
                Integer minRunwayLength, Integer maxRunwayLength,
                Integer minDestinations, Integer maxDestinations) {
            
            StringBuilder sql = new StringBuilder(
                "SELECT COUNT(DISTINCT a.id) " +
                "FROM airports a " +
                "LEFT JOIN runways rw ON rw.airport_ref = a.id " +
                "LEFT JOIN routes rt ON rt.source_airport_id = a.id " +
                "WHERE 1=1"
            );
            
            // WHERE clause parameters
            if (type != null && !type.isBlank()) sql.append(" AND a.type = CAST(? AS airport_type_enum)");
            if (continent != null && !continent.isBlank()) sql.append(" AND a.continent = CAST(? AS continent_enum)");
            if (country != null && !country.isBlank()) sql.append(" AND a.iso_country = ?");
            if (region != null && !region.isBlank()) sql.append(" AND a.iso_region = ?");
            if (scheduled != null) sql.append(" AND a.scheduled_service = ?");
            if (minElevation != null) sql.append(" AND a.elevation_ft >= ?");
            if (maxElevation != null) sql.append(" AND a.elevation_ft <= ?");
            
            sql.append(" GROUP BY a.id ");
            sql.append(" HAVING 1=1");
            
            if (minRunways != null) sql.append(" AND COUNT(DISTINCT rw.id) >= ?");
            if (maxRunways != null) sql.append(" AND COUNT(DISTINCT rw.id) <= ?");
            if (minRunwayLength != null) sql.append(" AND MAX(rw.length_ft) >= ?");
            if (maxRunwayLength != null) sql.append(" AND MAX(rw.length_ft) <= ?");
            if (minDestinations != null) sql.append(" AND COUNT(DISTINCT rt.id) >= ?");
            if (maxDestinations != null) sql.append(" AND COUNT(DISTINCT rt.id) <= ?");
            
            // Compte final
            sql = new StringBuilder("SELECT COUNT(*) FROM (" + sql.toString() + ") as filtered_airports");
            
            try (Connection conn = DatabaseConfig.getConnection();
                PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
                
                int paramIndex = 1;
                
                // WHERE clause parameters
                if (type != null && !type.isBlank()) stmt.setString(paramIndex++, type);
                if (continent != null && !continent.isBlank()) stmt.setString(paramIndex++, continent);
                if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
                if (region != null && !region.isBlank()) stmt.setString(paramIndex++, region);
                if (scheduled != null) stmt.setBoolean(paramIndex++, scheduled);
                if (minElevation != null) stmt.setInt(paramIndex++, minElevation);
                if (maxElevation != null) stmt.setInt(paramIndex++, maxElevation);
                
                // HAVING clause parameters
                if (minRunways != null) stmt.setInt(paramIndex++, minRunways);
                if (maxRunways != null) stmt.setInt(paramIndex++, maxRunways);
                if (minRunwayLength != null) stmt.setInt(paramIndex++, minRunwayLength);
                if (maxRunwayLength != null) stmt.setInt(paramIndex++, maxRunwayLength);
                if (minDestinations != null) stmt.setInt(paramIndex++, minDestinations);
                if (maxDestinations != null) stmt.setInt(paramIndex++, maxDestinations);
                
                ResultSet rs = stmt.executeQuery();
                if (rs.next()) {
                    return rs.getInt(1);
                }
                return 0;
                
            } catch (SQLException e) {
                log.error("Error counting airports", e);
                throw new RuntimeException(e);
            }
        }
        public List<Airport> searchAirports(String query, int limit) {
            List<Airport> airports = new ArrayList<>();
            String sql = 
                "SELECT id, ident, iata_code, icao_code, type, name, municipality, " +
                "latitude_deg, longitude_deg, elevation_ft, continent, iso_country, " +
                "iso_region, scheduled_service, tz_database, home_link, wikipedia_link, keywords " +
                "FROM airports " +
                "WHERE LOWER(name) LIKE LOWER(?) " +
                "   OR LOWER(municipality) LIKE LOWER(?) " +
                "   OR UPPER(iata_code) = UPPER(?) " +
                "   OR UPPER(icao_code) = UPPER(?) " +
                "   OR UPPER(ident) = UPPER(?) " +
                "   OR LOWER(keywords) LIKE LOWER(?) " +
                "ORDER BY " +
                "  CASE " +
                "    WHEN UPPER(iata_code) = UPPER(?) THEN 1 " +
                "    WHEN UPPER(icao_code) = UPPER(?) THEN 2 " +
                "    WHEN LOWER(name) LIKE LOWER(?) THEN 3 " +
                "    ELSE 4 " +
                "  END, name " +
                "LIMIT ?";
    
            try (Connection conn = DatabaseConfig.getConnection();
                 PreparedStatement stmt = conn.prepareStatement(sql)) {
    
                String likeQuery = "%" + query + "%";
                stmt.setString(1, likeQuery);  // name
                stmt.setString(2, likeQuery);  // municipality
                stmt.setString(3, query);      // iata exact
                stmt.setString(4, query);      // icao exact
                stmt.setString(5, query);      // ident exact
                stmt.setString(6, likeQuery);  // keywords
                stmt.setString(7, query);      // order by iata
                stmt.setString(8, query);      // order by icao
                stmt.setString(9, likeQuery);  // order by name
                stmt.setInt(10, limit);
    
                ResultSet rs = stmt.executeQuery();
                while (rs.next()) {
                    airports.add(mapAirport(rs));
                }
    
            } catch (SQLException e) {
                log.error("Error searching airports", e);
                throw new RuntimeException(e);
            }
    
            return (airports);
        }

        
        
        public Airport findByIdent(String ident) {
            String sql = 
                "SELECT id, ident, iata_code, icao_code, type, name, municipality, " +
                "latitude_deg, longitude_deg, elevation_ft, continent, iso_country, " +
                "iso_region, scheduled_service, tz_database, home_link, wikipedia_link, keywords " +
                "FROM airports WHERE ident = ? OR iata_code = ? OR icao_code = ?";
    
            try (Connection conn = DatabaseConfig.getConnection();
                 PreparedStatement stmt = conn.prepareStatement(sql)) {
    
                stmt.setString(1, ident);
                stmt.setString(2, ident);
                stmt.setString(3, ident);
    
                ResultSet rs = stmt.executeQuery();
                if (rs.next()) {
                    return mapAirport(rs);
                }
    
            } catch (SQLException e) {
                log.error("Error finding airport by ident", e);
                throw new RuntimeException(e);
            }
    
            return (null);
        }
        public List<Airport> findNearby(String ident, int radiusKm, int limit) {
            String sql = 
                "WITH target AS ( " +
                "  SELECT latitude_deg, longitude_deg FROM airports WHERE ident = ? " +
                ") " +
                "SELECT a.id, a.ident, a.iata_code, a.icao_code, a.type, a.name, " +
                "       a.municipality, a.latitude_deg, a.longitude_deg, a.elevation_ft, " +
                "       a.continent, a.iso_country, a.iso_region, a.scheduled_service, " +
                "       a.tz_database, a.home_link, a.wikipedia_link, a.keywords, " +
                "       ROUND(CAST( " +
                "         6371 * acos( " +
                "           cos(radians(t.latitude_deg)) * cos(radians(a.latitude_deg)) * " +
                "           cos(radians(a.longitude_deg) - radians(t.longitude_deg)) + " +
                "           sin(radians(t.latitude_deg)) * sin(radians(a.latitude_deg)) " +
                "         ) AS numeric), 2) AS distance_km " +
                "FROM airports a, target t " +
                "WHERE a.ident != ? " +
                "  AND 6371 * acos( " +
                "        cos(radians(t.latitude_deg)) * cos(radians(a.latitude_deg)) * " +
                "        cos(radians(a.longitude_deg) - radians(t.longitude_deg)) + " +
                "        sin(radians(t.latitude_deg)) * sin(radians(a.latitude_deg)) " +
                "      ) <= ? " +
                "ORDER BY distance_km " +
                "LIMIT ?";
    
            List<Airport> airports = new ArrayList<>();
    
            try (Connection conn = DatabaseConfig.getConnection();
                 PreparedStatement stmt = conn.prepareStatement(sql)) {
    
                stmt.setString(1, ident);
                stmt.setString(2, ident);
                stmt.setInt(3, radiusKm);
                stmt.setInt(4, limit);
    
                ResultSet rs = stmt.executeQuery();
                while (rs.next()) {
                    airports.add(mapAirport(rs));
                }
    
            } catch (SQLException e) {
                log.error("Error finding nearby airports", e);
                throw new RuntimeException(e);
            }
    
            return airports;
        }
    
        /**
         * Compte le nombre total d'aéroports avec filtres
         */


    public List<Map<String, Object>> findForMap(
            List<String> types, String country, Boolean scheduled,
            Double minLat, Double maxLat,
            Double minLon, Double maxLon,
            String continent,  // NOUVEAU
            List<String> regions,  // NOUVEAU
            int limit
    ) {
        List<Map<String, Object>> airports = new ArrayList<>();

        // Calculer la taille de la vue
        double viewSize = 0;
        if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
            viewSize = (maxLat - minLat) * (maxLon - minLon);
            log.info(" View size: {}, Requested limit: {}", viewSize, limit);
        }

        // Si AUCUN type fourni par l’utilisateur -> stratégie automatique
        List<String> typeFilterList = types;

        if (typeFilterList == null || typeFilterList.isEmpty()) {
            if (viewSize > 10000) {
                typeFilterList = List.of("large_airport");
                limit = Math.min(limit, 500);
                log.info(" World view - only large airports");
            }
            else if (viewSize > 1000) {
                typeFilterList = List.of("large_airport", "medium_airport");
                limit = Math.min(limit, 1500);
                log.info(" Continent view - large + medium");
            }
            else if (viewSize > 100) {
                typeFilterList = List.of("large_airport", "medium_airport", "small_airport");
                limit = Math.min(limit, 3000);
                log.info(" Country view - large + medium + small");
            }
            else {
                // Vue locale → tous les types
                log.info(" Local view - user did not specify types, loading all");
            }
        }

        // Construction dynamique SQL
        StringBuilder sql = new StringBuilder(
                "SELECT id, ident, iata_code, icao_code, name, type, " +
                        "latitude_deg, longitude_deg, iso_country " +
                        "FROM airports WHERE 1=1"
        );

        // Filtre par liste de types (si défini)
        if (typeFilterList != null && !typeFilterList.isEmpty()) {
            sql.append(" AND type IN (");
            sql.append("CAST(? AS airport_type_enum), ".repeat(typeFilterList.size()));
            sql.setLength(sql.length() - 2); // retire la dernière virgule et espace
            sql.append(")");
        }

        // Filtre pays
        if (country != null && !country.isBlank()) {
            sql.append(" AND iso_country = ?");
        }

        // Filtre scheduled
        if (scheduled != null) {
            sql.append(" AND scheduled_service = ?");
        }

        // Filtre bounds
        if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
            sql.append(" AND latitude_deg BETWEEN ? AND ?");
            sql.append(" AND longitude_deg BETWEEN ? AND ?");
        }

        if (continent != null && !continent.isBlank()) {
            sql.append(" AND continent = CAST(? AS continent_enum)");
        }
        
        // Filtre regions
        if (regions != null && !regions.isEmpty()) {
            sql.append(" AND iso_region IN (");
            sql.append("?, ".repeat(regions.size()));
            sql.setLength(sql.length() - 2);
            sql.append(")");
        }
        

        // Tri automatique
        sql.append(" ORDER BY CASE type ");
        sql.append("   WHEN 'large_airport' THEN 1 ");
        sql.append("   WHEN 'medium_airport' THEN 2 ");
        sql.append("   WHEN 'small_airport' THEN 3 ");
        sql.append("   WHEN 'seaplane_base' THEN 4 ");
        sql.append("   WHEN 'heliport' THEN 5 ");
        sql.append("   ELSE 6 END, name LIMIT ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;

            // Appliquer les types
            if (typeFilterList != null && !typeFilterList.isEmpty()) {
                for (String t : typeFilterList) {
                    stmt.setString(paramIndex++, t);
                }
            }

            // country
            if (country != null && !country.isBlank()) {
                stmt.setString(paramIndex++, country);
            }

            // scheduled
            if (scheduled != null) {
                stmt.setBoolean(paramIndex++, scheduled);
            }

            // bounds
            if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
                stmt.setDouble(paramIndex++, minLat);
                stmt.setDouble(paramIndex++, maxLat);
                stmt.setDouble(paramIndex++, minLon);
                stmt.setDouble(paramIndex++, maxLon);
            }

            if (continent != null && !continent.isBlank()) {
               stmt.setString(paramIndex++, continent);
            }

            if (regions != null && !regions.isEmpty()) {
                for(String r:regions){
                    stmt.setString(paramIndex++,r);
                }
            }


            stmt.setInt(paramIndex++, limit);

            long startTime = System.currentTimeMillis();
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> airport = new HashMap<>();
                airport.put("id", rs.getInt("id"));
                airport.put("ident", rs.getString("ident"));
                airport.put("iataCode", rs.getString("iata_code"));
                airport.put("icaoCode", rs.getString("icao_code"));
                airport.put("name", rs.getString("name"));
                airport.put("type", rs.getString("type"));
                airport.put("lat", rs.getDouble("latitude_deg"));
                airport.put("lon", rs.getDouble("longitude_deg"));
                airport.put("country", rs.getString("iso_country"));
                airports.add(airport);
            }

            long duration = System.currentTimeMillis() - startTime;
            log.info("✅ Loaded {} airports in {}ms", airports.size(), duration);

        } catch (SQLException e) {
            log.error("❌ Error findForMap", e);
            throw new RuntimeException(e);
        }

        return airports;
    }
    /**
            * NOUVEAU: Récupération par tuiles (tile-based) - Approche Google Maps
            * Divise le monde en grille et charge uniquement la tuile visible
            */
    public List<Map<String, Object>> findByTile(int zoom, int tileX, int tileY,
                    List<String> types, String country, Boolean scheduled) {
            // Calculer les bounds de la tuile
            double n = Math.PI - (2.0 * Math.PI * tileY) / Math.pow(2.0, zoom);
            double minLat = Math.toDegrees(Math.atan(Math.sinh(n)));

            n = Math.PI - (2.0 * Math.PI * (tileY + 1)) / Math.pow(2.0, zoom);
            double maxLat = Math.toDegrees(Math.atan(Math.sinh(n)));

            double minLon = (tileX / Math.pow(2.0, zoom) * 360.0) - 180.0;
            double maxLon = ((tileX + 1) / Math.pow(2.0, zoom) * 360.0) - 180.0;

            log.info("🗺️ Loading tile {}/{}/{} (bounds: lat[{},{}], lon[{},{}])", 
            zoom, tileX, tileY, minLat, maxLat, minLon, maxLon);

            // Limite adaptative selon le zoom
            int limit = zoom < 4 ? 200 : zoom < 6 ? 500 : zoom < 8 ? 1000 : 2000;

            return findForMap(types, country, scheduled, minLat, maxLat, minLon, maxLon,null,null, limit);
            }

            /**
            * OPTIMISÉ: Compte rapide avec estimation pour grandes tables
            */
            public int countAirportsForMap(List<String> types, String country, Boolean scheduled,
                                           Double minLat, Double maxLat,
                                           Double minLon, Double maxLon) {

                StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM airports WHERE 1=1");

                // --- Filtre LIST de types ---
                if (types != null && !types.isEmpty()) {
                    sql.append(" AND type IN (");
                    sql.append("CAST(? AS airport_type_enum), ".repeat(types.size()));
                    sql.setLength(sql.length() - 2); // retire la dernière virgule et espace
                    sql.append(")");
                }

                if (country != null && !country.isBlank()) {
                    sql.append(" AND iso_country = ?");
                }

                if (scheduled != null) {
                    sql.append(" AND scheduled_service = ?");
                }

                if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
                    sql.append(" AND latitude_deg BETWEEN ? AND ?");
                    sql.append(" AND longitude_deg BETWEEN ? AND ?");
                }

                try (Connection conn = DatabaseConfig.getConnection();
                     PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

                    int paramIndex = 1;

                    // --- Set Types (List<String>) ---
                    if (types != null && !types.isEmpty()) {
                        for (String t : types) {
                            stmt.setString(paramIndex++, t);
                        }
                    }

                    if (country != null && !country.isBlank()) {
                        stmt.setString(paramIndex++, country);
                    }

                    if (scheduled != null) {
                        stmt.setBoolean(paramIndex++, scheduled);
                    }

                    if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
                        stmt.setDouble(paramIndex++, minLat);
                        stmt.setDouble(paramIndex++, maxLat);
                        stmt.setDouble(paramIndex++, minLon);
                        stmt.setDouble(paramIndex++, maxLon);
                    }

                    ResultSet rs = stmt.executeQuery();
                    if (rs.next()) {
                        return rs.getInt(1);
                    }

                } catch (SQLException e) {
                    log.error("❌ Error counting airports", e);
                }

                return 0;
            }

            private Airport mapAirport(ResultSet rs) throws SQLException {
                Airport airport = new Airport();
                airport.setId(rs.getInt("id"));
                airport.setIdent(rs.getString("ident"));
                airport.setIataCode(rs.getString("iata_code"));
                airport.setIcaoCode(rs.getString("icao_code"));
                airport.setType(rs.getString("type"));
                airport.setName(rs.getString("name"));
                airport.setMunicipality(rs.getString("municipality"));
                airport.setLatitudeDeg(rs.getBigDecimal("latitude_deg"));
                airport.setLongitudeDeg(rs.getBigDecimal("longitude_deg"));
                airport.setElevationFt(rs.getInt("elevation_ft"));
                airport.setContinent(rs.getString("continent"));
                airport.setIsoCountry(rs.getString("iso_country"));
                airport.setIsoRegion(rs.getString("iso_region"));
                airport.setScheduledService(rs.getBoolean("scheduled_service"));
                airport.setTzDatabase(rs.getString("tz_database"));
                airport.setHomeLink(rs.getString("home_link"));
                airport.setWikipediaLink(rs.getString("wikipedia_link"));
                airport.setKeywords(rs.getString("keywords"));
                
                // Nouveaux champs
                if (columnExists(rs, "runway_count")) {
                    airport.setRunwayCount(rs.getInt("runway_count"));
                }
                if (columnExists(rs, "longest_runway_length")) {
                    airport.setLongestRunwayLength(rs.getInt("longest_runway_length"));
                }
                if (columnExists(rs, "destination_count")) {
                    airport.setDestinationCount(rs.getInt("destination_count"));
                }
                
                return airport;
            }
            
            private boolean columnExists(ResultSet rs, String columnName) {
                try {
                    rs.findColumn(columnName);
                    return true;
                } catch (SQLException e) {
                    return false;
                }
            }

    public List<Map<String, Object>> findByRegion(String regionCode, int limit) throws SQLException {
    String sql = 
        "SELECT id, ident, name, iata_code, icao_code, type, municipality, " +
        "latitude_deg, longitude_deg, scheduled_service " +
        "FROM airports WHERE iso_region = ? " +
        "ORDER BY scheduled_service DESC, type, name " +
        "LIMIT ?";
    
    List<Map<String, Object>> airports = new ArrayList<>();
    
    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql)) {
        
        stmt.setString(1, regionCode);
        stmt.setInt(2, limit);
        
        ResultSet rs = stmt.executeQuery();
        while (rs.next()) {
            Map<String, Object> airport = new LinkedHashMap<>();
            airport.put("id", rs.getInt("id"));
            airport.put("ident", rs.getString("ident"));
            airport.put("name", rs.getString("name"));
            airport.put("iataCode", rs.getString("iata_code"));
            airport.put("icaoCode", rs.getString("icao_code"));
            airport.put("type", rs.getString("type"));
            airport.put("municipality", rs.getString("municipality"));
            airport.put("latitude", rs.getBigDecimal("latitude_deg"));
            airport.put("longitude", rs.getBigDecimal("longitude_deg"));
            airport.put("scheduledService", rs.getBoolean("scheduled_service"));
            airports.add(airport);
        }
    }
    
        return airports;
    }

    public List<Map<String, Object>> findByCountry(String countryCode, int limit) throws SQLException {
        String sql = 
            "SELECT id, ident, name, iata_code, icao_code, type, municipality, " +
            "latitude_deg, longitude_deg, scheduled_service " +
            "FROM airports WHERE iso_country = ? " +
            "ORDER BY scheduled_service DESC, type, name " +
            "LIMIT ?";
        
        List<Map<String, Object>> airports = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, countryCode);
            stmt.setInt(2, limit);
            
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> airport = new LinkedHashMap<>();
                airport.put("id", rs.getInt("id"));
                airport.put("ident", rs.getString("ident"));
                airport.put("name", rs.getString("name"));
                airport.put("iataCode", rs.getString("iata_code"));
                airport.put("icaoCode", rs.getString("icao_code"));
                airport.put("type", rs.getString("type"));
                airport.put("municipality", rs.getString("municipality"));
                airport.put("latitude", rs.getBigDecimal("latitude_deg"));
                airport.put("longitude", rs.getBigDecimal("longitude_deg"));
                airport.put("scheduledService", rs.getBoolean("scheduled_service"));
                airports.add(airport);
            }
        }
        
        return airports;
    }

    public Map<String, Object> getRegionAirportStats(String regionCode) throws SQLException {
            String sql = 
                "SELECT " +
                "  COUNT(*) as total, " +
                "  COUNT(*) FILTER (WHERE scheduled_service = true) as scheduled, " +
                "  COUNT(*) FILTER (WHERE type = 'large_airport') as large, " +
                "  COUNT(*) FILTER (WHERE type = 'medium_airport') as medium, " +
                "  COUNT(*) FILTER (WHERE type = 'small_airport') as small " +
                "FROM airports WHERE iso_region = ?";
            
            Map<String, Object> stats = new LinkedHashMap<>();
            
            try (Connection conn = DatabaseConfig.getConnection();
                PreparedStatement stmt = conn.prepareStatement(sql)) {
                
                stmt.setString(1, regionCode);
                ResultSet rs = stmt.executeQuery();
                
                if (rs.next()) {
                    stats.put("total", rs.getInt("total"));
                    stats.put("scheduled", rs.getInt("scheduled"));
                    stats.put("large", rs.getInt("large"));
                    stats.put("medium", rs.getInt("medium"));
                    stats.put("small", rs.getInt("small"));
                }
            }
            
            return stats;
        }


        public Airport findById(Integer id) {
        if (id == null) return null;
        
        String sql = 
            "SELECT id, ident, iata_code, icao_code, type, name, municipality, " +
            "latitude_deg, longitude_deg, elevation_ft, continent, iso_country, " +
            "iso_region, scheduled_service, tz_database, home_link, wikipedia_link, keywords " +
            "FROM airports WHERE id = ?";
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setInt(1, id);
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return mapAirport(rs);
            }
            
        } catch (SQLException e) {
            log.error("Error finding airport by id", e);
            throw new RuntimeException(e);
        }
        
        return null;
    }
   

}
