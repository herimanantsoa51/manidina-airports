package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;



public class RouteRepository {
    private static final Logger log = LoggerFactory.getLogger(RouteRepository.class);

    /**
     * Liste des routes avec filtres
     */
    public List<Route> findRoutes(String airline, Integer stops, 
                                   Boolean codeshare, int limit, int offset) {
        List<Route> routes = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, airline_code, airline_id, source_airport_code, " +
            "source_airport_id, destination_airport_code, destination_airport_id, " +
            "codeshare, stops, created_at FROM routes WHERE 1=1"
        );

        if (airline != null && !airline.isBlank()) {
            sql.append(" AND (UPPER(airline_code) = UPPER(?) OR airline_id IN " +
                      "(SELECT id FROM airlines WHERE UPPER(iata_code) = UPPER(?) " +
                      "OR UPPER(icao_code) = UPPER(?)))");
        }
        if (stops != null) {
            sql.append(" AND stops = ?");
        }
        if (codeshare != null) {
            sql.append(" AND codeshare = ?");
        }

        sql.append(" ORDER BY airline_code, source_airport_code LIMIT ? OFFSET ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (airline != null && !airline.isBlank()) {
                stmt.setString(paramIndex++, airline);
                stmt.setString(paramIndex++, airline);
                stmt.setString(paramIndex++, airline);
            }
            if (stops != null) stmt.setInt(paramIndex++, stops);
            if (codeshare != null) stmt.setBoolean(paramIndex++, codeshare);
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                routes.add(mapRoute(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding routes", e);
            throw new RuntimeException(e);
        }

        return routes;
    }

    /**
     * Routes entre deux aéroports
     */
    public List<Map<String, Object>> findBetweenAirports(String origin, String destination) {
        String sql = 
            "SELECT r.id, r.airline_code, r.stops, r.codeshare, " +
            "al.name as airline_name, al.active, " +
            "src.ident as source_ident, src.name as source_name, src.iata_code as source_iata, " +
            "dst.ident as dest_ident, dst.name as dest_name, dst.iata_code as dest_iata " +
            "FROM routes r " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "LEFT JOIN airlines al ON al.id = r.airline_id " +
            "WHERE (src.ident = ? OR src.iata_code = ? OR src.icao_code = ?) " +
            "  AND (dst.ident = ? OR dst.iata_code = ? OR dst.icao_code = ?) " +
            "ORDER BY r.stops, al.name";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, origin);
            stmt.setString(2, origin);
            stmt.setString(3, origin);
            stmt.setString(4, destination);
            stmt.setString(5, destination);
            stmt.setString(6, destination);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> route = new HashMap<>();
                route.put("routeId", rs.getInt("id"));
                route.put("airlineCode", rs.getString("airline_code"));
                route.put("airlineName", rs.getString("airline_name"));
                route.put("stops", rs.getInt("stops"));
                route.put("codeshare", rs.getBoolean("codeshare"));
                route.put("source", Map.of(
                    "ident", rs.getString("source_ident"),
                    "name", rs.getString("source_name"),
                    "iataCode", rs.getString("source_iata")
                ));
                route.put("destination", Map.of(
                    "ident", rs.getString("dest_ident"),
                    "name", rs.getString("dest_name"),
                    "iataCode", rs.getString("dest_iata")
                ));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error finding routes between airports", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Routes au départ d'un aéroport
     */
    public List<Map<String, Object>> findOutgoingRoutes(Integer airportId, int limit) {
        String sql = 
            "SELECT r.id, r.airline_code, r.stops, " +
            "al.name as airline_name, " +
            "dst.ident as dest_ident, dst.name as dest_name, " +
            "dst.iata_code as dest_iata, dst.municipality as dest_city, " +
            "dst.iso_country as dest_country " +
            "FROM routes r " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "LEFT JOIN airlines al ON al.id = r.airline_id " +
            "WHERE r.source_airport_id = ? " +
            "ORDER BY dst.name " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airportId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> route = new HashMap<>();
                route.put("routeId", rs.getInt("id"));
                route.put("airlineCode", rs.getString("airline_code"));
                route.put("airlineName", rs.getString("airline_name"));
                route.put("stops", rs.getInt("stops"));
                route.put("destination", Map.of(
                    "ident", rs.getString("dest_ident"),
                    "name", rs.getString("dest_name"),
                    "iataCode", rs.getString("dest_iata"),
                    "city", rs.getString("dest_city"),
                    "country", rs.getString("dest_country")
                ));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error finding outgoing routes", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Routes à l'arrivée d'un aéroport
     */
    public List<Map<String, Object>> findIncomingRoutes(Integer airportId, int limit) {
        String sql = 
            "SELECT r.id, r.airline_code, r.stops, " +
            "al.name as airline_name, " +
            "src.ident as source_ident, src.name as source_name, " +
            "src.iata_code as source_iata, src.municipality as source_city, " +
            "src.iso_country as source_country " +
            "FROM routes r " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "LEFT JOIN airlines al ON al.id = r.airline_id " +
            "WHERE r.destination_airport_id = ? " +
            "ORDER BY src.name " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airportId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> route = new HashMap<>();
                route.put("routeId", rs.getInt("id"));
                route.put("airlineCode", rs.getString("airline_code"));
                route.put("airlineName", rs.getString("airline_name"));
                route.put("stops", rs.getInt("stops"));
                route.put("source", Map.of(
                    "ident", rs.getString("source_ident"),
                    "name", rs.getString("source_name"),
                    "iataCode", rs.getString("source_iata"),
                    "city", rs.getString("source_city"),
                    "country", rs.getString("source_country")
                ));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error finding incoming routes", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Compte routes sortantes
     */
    public int countOutgoingRoutes(Integer airportId) {
        String sql = "SELECT COUNT(*) FROM routes WHERE source_airport_id = ?";
        return countRoutes(sql, airportId);
    }

    /**
     * Compte routes entrantes
     */
    public int countIncomingRoutes(Integer airportId) {
        String sql = "SELECT COUNT(*) FROM routes WHERE destination_airport_id = ?";
        return countRoutes(sql, airportId);
    }

    private int countRoutes(String sql, Integer airportId) {
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airportId);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting routes", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * Routes d'une compagnie
     */
    public List<Map<String, Object>> findByAirline(Integer airlineId, int limit) {
        String sql = 
            "SELECT r.id, r.airline_code, r.stops, r.codeshare, " +
            "src.ident as source_ident, src.name as source_name, src.iata_code as source_iata, " +
            "dst.ident as dest_ident, dst.name as dest_name, dst.iata_code as dest_iata " +
            "FROM routes r " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "WHERE r.airline_id = ? " +
            "ORDER BY src.name, dst.name " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> route = new HashMap<>();
                route.put("routeId", rs.getInt("id"));
                route.put("stops", rs.getInt("stops"));
                route.put("codeshare", rs.getBoolean("codeshare"));
                route.put("source", Map.of(
                    "ident", rs.getString("source_ident"),
                    "name", rs.getString("source_name"),
                    "iataCode", rs.getString("source_iata")
                ));
                route.put("destination", Map.of(
                    "ident", rs.getString("dest_ident"),
                    "name", rs.getString("dest_name"),
                    "iataCode", rs.getString("dest_iata")
                ));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error finding routes by airline", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Routes d'une compagnie avec détails complets des aéroports
     */
    public List<Map<String, Object>> findByAirlineWithDetails(Integer airlineId, int limit) {
        String sql = 
            "SELECT r.id, r.airline_code, r.stops, r.codeshare, " +
            "  src.iata_code as source_iata, src.name as source_name, " +
            "  src.municipality as source_city, src.iso_country as source_country, " +
            "  dst.iata_code as dest_iata, dst.name as dest_name, " +
            "  dst.municipality as dest_city, dst.iso_country as dest_country, " +
            "  STRING_AGG(DISTINCT ac.iata_code, ' ' ORDER BY ac.iata_code) as aircraft_codes " +
            "FROM routes r " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "LEFT JOIN route_aircraft ra ON ra.route_id = r.id " +
            "LEFT JOIN aircraft ac ON ac.id = ra.aircraft_id " +
            "WHERE r.airline_id = ? " +
            "GROUP BY r.id, r.airline_code, r.stops, r.codeshare, " +
            "         src.iata_code, src.name, src.municipality, src.iso_country, " +
            "         dst.iata_code, dst.name, dst.municipality, dst.iso_country " +
            "ORDER BY src.iata_code, dst.iata_code " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> route = new LinkedHashMap<>();
                route.put("routeId", rs.getInt("id"));
                route.put("sourceAirportCode", rs.getString("source_iata"));
                route.put("sourceAirportName", rs.getString("source_name"));
                route.put("sourceCity", rs.getString("source_city"));
                route.put("sourceCountry", rs.getString("source_country"));
                route.put("destinationAirportCode", rs.getString("dest_iata"));
                route.put("destinationAirportName", rs.getString("dest_name"));
                route.put("destinationCity", rs.getString("dest_city"));
                route.put("destinationCountry", rs.getString("dest_country"));
                route.put("stops", rs.getInt("stops"));
                route.put("codeshare", rs.getBoolean("codeshare"));
                route.put("aircraftCodes", rs.getString("aircraft_codes"));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error finding routes by airline with details", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Types d'avions utilisés par une compagnie
     */
    public List<Map<String, Object>> findAircraftByAirline(Integer airlineId) {
        String sql = 
            "SELECT ac.id, ac.name, ac.iata_code, ac.icao_code, " +
            "  COUNT(DISTINCT ra.route_id) as route_count " +
            "FROM aircraft ac " +
            "JOIN route_aircraft ra ON ra.aircraft_id = ac.id " +
            "JOIN routes r ON r.id = ra.route_id " +
            "WHERE r.airline_id = ? " +
            "GROUP BY ac.id, ac.name, ac.iata_code, ac.icao_code " +
            "ORDER BY route_count DESC, ac.name";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> aircraft = new LinkedHashMap<>();
                aircraft.put("id", rs.getInt("id"));
                aircraft.put("name", rs.getString("name"));
                aircraft.put("iataCode", rs.getString("iata_code"));
                aircraft.put("icaoCode", rs.getString("icao_code"));
                aircraft.put("routeCount", rs.getInt("route_count"));
                results.add(aircraft);
            }

        } catch (SQLException e) {
            log.error("Error finding aircraft by airline", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Statistiques d'une compagnie aérienne
     */
    public Map<String, Object> getAirlineStatistics(Integer airlineId) {
        String sql = 
            "SELECT " +
            "  COUNT(DISTINCT r.id) as total_routes, " +
            "  COUNT(DISTINCT CASE WHEN r.stops = 0 THEN r.id END) as direct_routes, " +
            "  COUNT(DISTINCT r.source_airport_id) + COUNT(DISTINCT r.destination_airport_id) as airports_served, " +
            "  COUNT(DISTINCT src.iso_country) + COUNT(DISTINCT dst.iso_country) as countries_served, " +
            "  COUNT(DISTINCT ra.aircraft_id) as aircraft_types " +
            "FROM routes r " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "LEFT JOIN route_aircraft ra ON ra.route_id = r.id " +
            "WHERE r.airline_id = ?";

        Map<String, Object> stats = new LinkedHashMap<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                stats.put("totalRoutes", rs.getInt("total_routes"));
                stats.put("directRoutes", rs.getInt("direct_routes"));
                stats.put("airportsServed", rs.getInt("airports_served"));
                stats.put("countriesServed", rs.getInt("countries_served"));
                stats.put("aircraftTypes", rs.getInt("aircraft_types"));
            }

        } catch (SQLException e) {
            log.error("Error getting airline statistics", e);
            throw new RuntimeException(e);
        }

        return stats;
    }

    /**
     * Top destinations d'une compagnie
     */
    public List<Map<String, Object>> getTopDestinations(Integer airlineId, int limit) {
        String sql = 
            "SELECT dst.iata_code as code, dst.name, COUNT(*) as count " +
            "FROM routes r " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "WHERE r.airline_id = ? AND dst.iata_code IS NOT NULL " +
            "GROUP BY dst.iata_code, dst.name " +
            "ORDER BY count DESC " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> dest = new LinkedHashMap<>();
                dest.put("code", rs.getString("code"));
                dest.put("name", rs.getString("name"));
                dest.put("count", rs.getInt("count"));
                results.add(dest);
            }

        } catch (SQLException e) {
            log.error("Error getting top destinations", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Aéroports desservis par une compagnie
     */
    public List<Map<String, Object>> findAirlineDestinations(Integer airlineId) {
        String sql = 
            "SELECT DISTINCT a.id, a.ident, a.iata_code, a.name, " +
            "a.municipality, a.iso_country, " +
            "COUNT(DISTINCT r.id) as route_count " +
            "FROM airports a " +
            "JOIN routes r ON (r.source_airport_id = a.id OR r.destination_airport_id = a.id) " +
            "WHERE r.airline_id = ? " +
            "GROUP BY a.id, a.ident, a.iata_code, a.name, a.municipality, a.iso_country " +
            "ORDER BY route_count DESC, a.name";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airlineId);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> airport = new HashMap<>();
                airport.put("id", rs.getInt("id"));
                airport.put("ident", rs.getString("ident"));
                airport.put("iataCode", rs.getString("iata_code"));
                airport.put("name", rs.getString("name"));
                airport.put("city", rs.getString("municipality"));
                airport.put("country", rs.getString("iso_country"));
                airport.put("routeCount", rs.getInt("route_count"));
                results.add(airport);
            }

        } catch (SQLException e) {
            log.error("Error finding airline destinations", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Destinations groupées depuis un aéroport avec compagnies et avions
     */
    public List<Map<String, Object>> findGroupedDestinations(Integer airportId, int limit) {
        String sql = 
            "SELECT " +
            "  dst.id as dest_id, dst.ident as dest_ident, dst.name as dest_name, " +
            "  dst.iata_code as dest_iata, dst.icao_code as dest_icao, " +
            "  dst.municipality as dest_city, dst.iso_country as dest_country, " +
            "  dst.latitude_deg as dest_lat, dst.longitude_deg as dest_lon, " +
            "  COUNT(DISTINCT r.id) as flight_count, " +
            "  COUNT(DISTINCT r.airline_id) as airline_count, " +
            "  STRING_AGG(DISTINCT al.name, ', ' ORDER BY al.name) as airlines, " +
            "  STRING_AGG(DISTINCT al.iata_code, ', ' ORDER BY al.iata_code) as airline_codes, " +
            "  STRING_AGG(DISTINCT ac.name, ', ' ORDER BY ac.name) as aircraft_names, " +
            "  STRING_AGG(DISTINCT ac.iata_code, ', ' ORDER BY ac.iata_code) as aircraft_codes " +
            "FROM routes r " +
            "JOIN airports dst ON dst.id = r.destination_airport_id " +
            "LEFT JOIN airlines al ON al.id = r.airline_id " +
            "LEFT JOIN route_aircraft ra ON ra.route_id = r.id " +
            "LEFT JOIN aircraft ac ON ac.id = ra.aircraft_id " +
            "WHERE r.source_airport_id = ? " +
            "GROUP BY dst.id, dst.ident, dst.name, dst.iata_code, dst.icao_code, " +
            "         dst.municipality, dst.iso_country, dst.latitude_deg, dst.longitude_deg " +
            "ORDER BY flight_count DESC, dst.name " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, airportId);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> dest = new HashMap<>();
                dest.put("id", rs.getInt("dest_id"));
                dest.put("ident", rs.getString("dest_ident"));
                dest.put("name", rs.getString("dest_name"));
                dest.put("iataCode", rs.getString("dest_iata"));
                dest.put("icaoCode", rs.getString("dest_icao"));
                dest.put("city", rs.getString("dest_city"));
                dest.put("country", rs.getString("dest_country"));
                dest.put("latitude", rs.getBigDecimal("dest_lat"));
                dest.put("longitude", rs.getBigDecimal("dest_lon"));
                dest.put("flightCount", rs.getInt("flight_count"));
                dest.put("airlineCount", rs.getInt("airline_count"));
                dest.put("airlines", rs.getString("airlines"));
                dest.put("airlineCodes", rs.getString("airline_codes"));
                dest.put("aircraftNames", rs.getString("aircraft_names"));
                dest.put("aircraftCodes", rs.getString("aircraft_codes"));
                results.add(dest);
            }

        } catch (SQLException e) {
            log.error("Error finding grouped destinations", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Détails des routes entre deux aéroports spécifiques avec avions
     */
    /**
 * Détails des routes entre deux aéroports spécifiques avec avions et direction
 */
public List<Map<String, Object>> findRouteDetails(String sourceIdent, String destIdent) {
    String sql = 
        "WITH route_pairs AS ( " +
        "  SELECT r.id, r.airline_code, r.stops, r.codeshare, " +
        "    al.id as airline_id, al.name as airline_name, al.iata_code as airline_iata, " +
        "    al.icao_code as airline_icao, al.callsign, al.country as airline_country, " +
        "    STRING_AGG(DISTINCT ac.name, ', ' ORDER BY ac.name) as aircraft_names, " +
        "    STRING_AGG(DISTINCT ac.iata_code, ', ' ORDER BY ac.iata_code) as aircraft_codes, " +
        "    'outbound' as direction " +
        "  FROM routes r " +
        "  JOIN airports src ON src.id = r.source_airport_id " +
        "  JOIN airports dst ON dst.id = r.destination_airport_id " +
        "  LEFT JOIN airlines al ON al.id = r.airline_id " +
        "  LEFT JOIN route_aircraft ra ON ra.route_id = r.id " +
        "  LEFT JOIN aircraft ac ON ac.id = ra.aircraft_id " +
        "  WHERE (src.ident = ? OR src.iata_code = ? OR src.icao_code = ?) " +
        "    AND (dst.ident = ? OR dst.iata_code = ? OR dst.icao_code = ?) " +
        "  GROUP BY r.id, r.airline_code, r.stops, r.codeshare, " +
        "           al.id, al.name, al.iata_code, al.icao_code, al.callsign, al.country " +
        "), " +
        "return_routes AS ( " +
        "  SELECT r.id, r.airline_id, 'inbound' as direction " +
        "  FROM routes r " +
        "  JOIN airports src ON src.id = r.source_airport_id " +
        "  JOIN airports dst ON dst.id = r.destination_airport_id " +
        "  WHERE (src.ident = ? OR src.iata_code = ? OR src.icao_code = ?) " +
        "    AND (dst.ident = ? OR dst.iata_code = ? OR dst.icao_code = ?) " +
        ") " +
        "SELECT rp.*, " +
        "  CASE " +
        "    WHEN EXISTS (SELECT 1 FROM return_routes rr WHERE rr.airline_id = rp.airline_id) " +
        "    THEN 'roundtrip' " +
        "    ELSE 'outbound_only' " +
        "  END as route_type " +
        "FROM route_pairs rp " +
        "ORDER BY rp.airline_name";

    List<Map<String, Object>> results = new ArrayList<>();

    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql)) {

        // Outbound route parameters
        stmt.setString(1, sourceIdent);
        stmt.setString(2, sourceIdent);
        stmt.setString(3, sourceIdent);
        stmt.setString(4, destIdent);
        stmt.setString(5, destIdent);
        stmt.setString(6, destIdent);
        
        // Return route parameters (reversed)
        stmt.setString(7, destIdent);
        stmt.setString(8, destIdent);
        stmt.setString(9, destIdent);
        stmt.setString(10, sourceIdent);
        stmt.setString(11, sourceIdent);
        stmt.setString(12, sourceIdent);

        ResultSet rs = stmt.executeQuery();
        while (rs.next()) {
            Map<String, Object> route = new HashMap<>();
            route.put("routeId", rs.getInt("id"));
            route.put("airlineCode", rs.getString("airline_code"));
            route.put("stops", rs.getInt("stops"));
            route.put("codeshare", rs.getBoolean("codeshare"));
            route.put("airlineId", rs.getObject("airline_id"));
            route.put("airlineName", rs.getString("airline_name"));
            route.put("airlineIata", rs.getString("airline_iata"));
            route.put("airlineIcao", rs.getString("airline_icao"));
            route.put("callsign", rs.getString("callsign"));
            route.put("airlineCountry", rs.getString("airline_country"));
            route.put("aircraftNames", rs.getString("aircraft_names"));
            route.put("aircraftCodes", rs.getString("aircraft_codes"));
            route.put("routeType", rs.getString("route_type")); // 'roundtrip' ou 'outbound_only'
            results.add(route);
        }

    } catch (SQLException e) {
        log.error("Error finding route details", e);
        throw new RuntimeException(e);
    }

    return results;
}

    private Route mapRoute(ResultSet rs) throws SQLException {
        Route route = new Route();
        route.setId(rs.getInt("id"));
        route.setAirlineCode(rs.getString("airline_code"));
        route.setAirlineId((Integer) rs.getObject("airline_id"));
        route.setSourceAirportCode(rs.getString("source_airport_code"));
        route.setSourceAirportId(rs.getInt("source_airport_id"));
        route.setDestinationAirportCode(rs.getString("destination_airport_code"));
        route.setDestinationAirportId(rs.getInt("destination_airport_id"));
        route.setCodeshare(rs.getBoolean("codeshare"));
        route.setStops(rs.getInt("stops"));
        
        Timestamp ts = rs.getTimestamp("created_at");
        if (ts != null) {
            route.setCreatedAt(ts.toInstant());
        }
        
        return route;
    }
}
