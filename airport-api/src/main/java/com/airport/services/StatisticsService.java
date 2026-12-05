package com.airport.services;

import com.airport.config.DatabaseConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.*;

public class StatisticsService {
    private static final Logger log = LoggerFactory.getLogger(StatisticsService.class);
    private static volatile Map<String, Object> cachedDashboard;
    private static volatile long cachedDashboardAt;

    /**
     * Statistiques globales du système
     */
    public Map<String, Object> getOverviewStats() {
        log.info("Fetching overview statistics");

        Map<String, Object> stats = new HashMap<>();

        String sql = """
            SELECT 
                (SELECT COUNT(*) FROM airports) as total_airports,
                (SELECT COUNT(*) FROM airports WHERE scheduled_service = true) as scheduled_airports,
                (SELECT COUNT(DISTINCT type) FROM airports) as airport_types,
                (SELECT COUNT(*) FROM countries) as total_countries,
                (SELECT COUNT(*) FROM regions) as total_regions,
                (SELECT COUNT(*) FROM airlines) as total_airlines,
                (SELECT COUNT(*) FROM airlines WHERE active = true) as active_airlines,
                (SELECT COUNT(*) FROM routes) as total_routes,
                (SELECT COUNT(*) FROM routes WHERE stops = 0) as direct_routes,
                (SELECT COUNT(*) FROM runways) as total_runways,
                (SELECT COUNT(*) FROM airport_frequencies) as total_frequencies,
                (SELECT COUNT(*) FROM navaids) as total_navaids,
                (SELECT COUNT(*) FROM waypoints) as total_waypoints,
                (SELECT COUNT(*) FROM aircraft) as total_aircraft,
                (SELECT COUNT(*) FROM airport_comments) as total_comments,
                (SELECT COUNT(*) FROM route_aircraft) as total_route_aircraft,
                (SELECT COUNT(DISTINCT continent) FROM airports WHERE continent IS NOT NULL) as total_continents
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            if (rs.next()) {
                stats.put("airports", Map.of(
                    "total", rs.getInt("total_airports"),
                    "scheduled", rs.getInt("scheduled_airports"),
                    "types", rs.getInt("airport_types")
                ));
                stats.put("geography", Map.of(
                    "countries", rs.getInt("total_countries"),
                    "regions", rs.getInt("total_regions")
                ));
                stats.put("airlines", Map.of(
                    "total", rs.getInt("total_airlines"),
                    "active", rs.getInt("active_airlines")
                ));
                stats.put("routes", Map.of(
                    "total", rs.getInt("total_routes"),
                    "direct", rs.getInt("direct_routes"),
                    "withStops", rs.getInt("total_routes") - rs.getInt("direct_routes")
                ));
                stats.put("infrastructure", Map.of(
                    "runways", rs.getInt("total_runways"),
                    "frequencies", rs.getInt("total_frequencies"),
                    "navaids", rs.getInt("total_navaids"),
                    "waypoints", rs.getInt("total_waypoints"),
                    "aircraft", rs.getInt("total_aircraft"),
                    "comments", rs.getInt("total_comments"),
                    "routeAircraftLinks", rs.getInt("total_route_aircraft")
                ));
                Map<String, Object> dataset = new LinkedHashMap<>();
                dataset.put("airports", rs.getInt("total_airports"));
                dataset.put("routes", rs.getInt("total_routes"));
                dataset.put("airlines", rs.getInt("total_airlines"));
                dataset.put("waypoints", rs.getInt("total_waypoints"));
                dataset.put("navigationAids", rs.getInt("total_navaids"));
                dataset.put("frequencies", rs.getInt("total_frequencies"));
                dataset.put("runways", rs.getInt("total_runways"));
                dataset.put("aircraftTypes", rs.getInt("total_aircraft"));
                dataset.put("countries", rs.getInt("total_countries"));
                dataset.put("regions", rs.getInt("total_regions"));
                dataset.put("airportComments", rs.getInt("total_comments"));
                dataset.put("routeAircraftLinks", rs.getInt("total_route_aircraft"));
                stats.put("dataset", dataset);
                stats.put("totalRecords", dataset.values().stream().mapToInt(v -> ((Number) v).intValue()).sum());
                stats.put("continents", rs.getInt("total_continents"));
            }

        } catch (SQLException e) {
            log.error("Error fetching overview stats", e);
            throw new RuntimeException(e);
        }

        List<Map<String, Object>> airportTypes = new ArrayList<>();
        String typeSql = "SELECT type::text AS type, COUNT(*) AS count FROM airports GROUP BY type ORDER BY count DESC";
        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(typeSql)) {
            while (rs.next()) {
                airportTypes.add(Map.of(
                    "type", rs.getString("type"),
                    "count", rs.getInt("count")
                ));
            }
        } catch (SQLException e) {
            log.error("Error fetching airport type stats", e);
            throw new RuntimeException(e);
        }
        stats.put("airportTypes", airportTypes);
        return stats;
    }

    public Map<String, Object> getDashboardStats() {
        long now = System.currentTimeMillis();
        Map<String, Object> cached = cachedDashboard;
        if (cached != null && now - cachedDashboardAt < 15 * 60 * 1000L) {
            return cached;
        }
        synchronized (StatisticsService.class) {
            now = System.currentTimeMillis();
            if (cachedDashboard != null && now - cachedDashboardAt < 15 * 60 * 1000L) {
                return cachedDashboard;
            }
            Map<String, Object> dashboard = new LinkedHashMap<>();
            dashboard.put("overview", getOverviewStats());
            dashboard.put("continents", getStatsByContinent());
            dashboard.put("countries", getStatsByCountry("airports", 10));
            dashboard.put("airlines", getStatsByAirline(10));
            dashboard.put("topAirports", getTopAirports("routes", 10));
            dashboard.put("topRoutes", getTopRoutes(10));
            dashboard.put("connectivity", getConnectivityStats());
            dashboard.put("generatedAt", java.time.Instant.now().toString());
            cachedDashboard = dashboard;
            cachedDashboardAt = now;
            return dashboard;
        }
    }

    /**
     * Statistiques par pays
     */
    public List<Map<String, Object>> getStatsByCountry(String sortBy, int limit) {
        log.info("Fetching statistics by country (sortBy: {})", sortBy);

        String orderColumn = switch (sortBy) {
            case "routes" -> "route_count";
            case "airlines" -> "airline_count";
            case "scheduled" -> "scheduled_count";
            default -> "airport_count";
        };

        String sql = String.format("""
            SELECT 
                c.iso_code,
                c.name as country_name,
                c.continent,
                COUNT(DISTINCT a.id) as airport_count,
                COUNT(DISTINCT CASE WHEN a.scheduled_service = true THEN a.id END) as scheduled_count,
                COUNT(DISTINCT r.id) as route_count,
                COUNT(DISTINCT al.id) as airline_count
            FROM countries c
            LEFT JOIN airports a ON a.iso_country = c.iso_code
            LEFT JOIN routes r ON r.source_airport_id = a.id OR r.destination_airport_id = a.id
            LEFT JOIN airlines al ON al.country = c.iso_code
            GROUP BY c.iso_code, c.name, c.continent
            HAVING COUNT(DISTINCT a.id) > 0
            ORDER BY %s DESC
            LIMIT ?
            """, orderColumn);

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> country = new HashMap<>();
                country.put("isoCode", rs.getString("iso_code"));
                country.put("name", rs.getString("country_name"));
                country.put("continent", rs.getString("continent"));
                country.put("airports", rs.getInt("airport_count"));
                country.put("scheduledAirports", rs.getInt("scheduled_count"));
                country.put("routes", rs.getInt("route_count"));
                country.put("airlines", rs.getInt("airline_count"));
                results.add(country);
            }

        } catch (SQLException e) {
            log.error("Error fetching country statistics", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Statistiques par continent
     */
    public List<Map<String, Object>> getStatsByContinent() {
        log.info("Fetching statistics by continent");

        String sql = """
            SELECT 
                a.continent,
                COUNT(DISTINCT a.id) as airport_count,
                COUNT(DISTINCT CASE WHEN a.scheduled_service = true THEN a.id END) as scheduled_count,
                COUNT(DISTINCT a.iso_country) as country_count,
                COUNT(DISTINCT r.id) as route_count,
                AVG(a.elevation_ft) as avg_elevation
            FROM airports a
            LEFT JOIN routes r ON r.source_airport_id = a.id OR r.destination_airport_id = a.id
            GROUP BY a.continent
            ORDER BY airport_count DESC
            """;

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            while (rs.next()) {
                Map<String, Object> continent = new HashMap<>();
                continent.put("code", rs.getString("continent"));
                continent.put("name", getContinentName(rs.getString("continent")));
                continent.put("airports", rs.getInt("airport_count"));
                continent.put("scheduledAirports", rs.getInt("scheduled_count"));
                continent.put("countries", rs.getInt("country_count"));
                continent.put("routes", rs.getInt("route_count"));
                continent.put("avgElevation", rs.getInt("avg_elevation"));
                results.add(continent);
            }

        } catch (SQLException e) {
            log.error("Error fetching continent statistics", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Statistiques par compagnie aérienne
     */
    public List<Map<String, Object>> getStatsByAirline(int limit) {
        log.info("Fetching statistics by airline");

        String sql = """
            SELECT 
                al.id,
                al.name,
                al.iata_code,
                al.icao_code,
                al.country,
                al.active,
                COUNT(DISTINCT r.id) as route_count,
                COUNT(DISTINCT r.source_airport_id) as source_airports,
                COUNT(DISTINCT r.destination_airport_id) as destination_airports,
                COUNT(DISTINCT CASE WHEN r.stops = 0 THEN r.id END) as direct_routes
            FROM airlines al
            LEFT JOIN routes r ON r.airline_id = al.id
            GROUP BY al.id, al.name, al.iata_code, al.icao_code, al.country, al.active
            HAVING COUNT(DISTINCT r.id) > 0
            ORDER BY route_count DESC
            LIMIT ?
            """;

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> airline = new HashMap<>();
                airline.put("id", rs.getInt("id"));
                airline.put("name", rs.getString("name"));
                airline.put("iataCode", rs.getString("iata_code"));
                airline.put("icaoCode", rs.getString("icao_code"));
                airline.put("country", rs.getString("country"));
                airline.put("active", rs.getBoolean("active"));
                airline.put("routes", rs.getInt("route_count"));
                airline.put("sourceAirports", rs.getInt("source_airports"));
                airline.put("destinationAirports", rs.getInt("destination_airports"));
                airline.put("directRoutes", rs.getInt("direct_routes"));
                airline.put("totalAirports", 
                    rs.getInt("source_airports") + rs.getInt("destination_airports"));
                results.add(airline);
            }

        } catch (SQLException e) {
            log.error("Error fetching airline statistics", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Top aéroports par connectivité
     */
    public List<Map<String, Object>> getTopAirports(String metric, int limit) {
        log.info("Fetching top airports by metric: {}", metric);

        String sql = metric.equals("scheduled") ?
            """
            SELECT 
                a.id, a.ident, a.iata_code, a.name, a.municipality, 
                a.iso_country, a.type,
                COUNT(DISTINCT r.id) as route_count,
                COUNT(DISTINCT CASE WHEN r.source_airport_id = a.id THEN r.id END) as outgoing,
                COUNT(DISTINCT CASE WHEN r.destination_airport_id = a.id THEN r.id END) as incoming
            FROM airports a
            LEFT JOIN routes r ON r.source_airport_id = a.id OR r.destination_airport_id = a.id
            WHERE a.scheduled_service = true
            GROUP BY a.id, a.ident, a.iata_code, a.name, a.municipality, a.iso_country, a.type
            ORDER BY route_count DESC
            LIMIT ?
            """ :
            """
            SELECT 
                a.id, a.ident, a.iata_code, a.name, a.municipality, 
                a.iso_country, a.type,
                COUNT(DISTINCT r.id) as route_count,
                COUNT(DISTINCT CASE WHEN r.source_airport_id = a.id THEN r.id END) as outgoing,
                COUNT(DISTINCT CASE WHEN r.destination_airport_id = a.id THEN r.id END) as incoming
            FROM airports a
            LEFT JOIN routes r ON r.source_airport_id = a.id OR r.destination_airport_id = a.id
            GROUP BY a.id, a.ident, a.iata_code, a.name, a.municipality, a.iso_country, a.type
            HAVING COUNT(DISTINCT r.id) > 0
            ORDER BY route_count DESC
            LIMIT ?
            """;

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            int rank = 1;
            while (rs.next()) {
                Map<String, Object> airport = new HashMap<>();
                airport.put("rank", rank++);
                airport.put("id", rs.getInt("id"));
                airport.put("ident", rs.getString("ident"));
                airport.put("iataCode", rs.getString("iata_code"));
                airport.put("name", rs.getString("name"));
                airport.put("municipality", rs.getString("municipality"));
                airport.put("country", rs.getString("iso_country"));
                airport.put("type", rs.getString("type"));
                airport.put("totalRoutes", rs.getInt("route_count"));
                airport.put("outgoingRoutes", rs.getInt("outgoing"));
                airport.put("incomingRoutes", rs.getInt("incoming"));
                results.add(airport);
            }

        } catch (SQLException e) {
            log.error("Error fetching top airports", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Top routes par nombre de compagnies
     */
    public List<Map<String, Object>> getTopRoutes(int limit) {
        log.info("Fetching top routes");

        String sql = """
            SELECT 
                src.ident as source_ident,
                src.iata_code as source_iata,
                src.name as source_name,
                src.iso_country as source_country,
                dst.ident as dest_ident,
                dst.iata_code as dest_iata,
                dst.name as dest_name,
                dst.iso_country as dest_country,
                COUNT(DISTINCT r.airline_id) as airline_count,
                COUNT(*) as route_count,
                SUM(CASE WHEN r.stops = 0 THEN 1 ELSE 0 END) as direct_count
            FROM routes r
            JOIN airports src ON src.id = r.source_airport_id
            JOIN airports dst ON dst.id = r.destination_airport_id
            GROUP BY src.ident, src.iata_code, src.name, src.iso_country,
                     dst.ident, dst.iata_code, dst.name, dst.iso_country
            HAVING COUNT(DISTINCT r.airline_id) > 1
            ORDER BY airline_count DESC, route_count DESC
            LIMIT ?
            """;

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            int rank = 1;
            while (rs.next()) {
                Map<String, Object> route = new HashMap<>();
                route.put("rank", rank++);
                Map<String, Object> source = new HashMap<>();
                source.put("ident", rs.getString("source_ident"));
                source.put("iataCode", rs.getString("source_iata"));
                source.put("name", rs.getString("source_name"));
                source.put("country", rs.getString("source_country"));
                route.put("source", source);
                Map<String, Object> destination = new HashMap<>();
                destination.put("ident", rs.getString("dest_ident"));
                destination.put("iataCode", rs.getString("dest_iata"));
                destination.put("name", rs.getString("dest_name"));
                destination.put("country", rs.getString("dest_country"));
                route.put("destination", destination);
                route.put("airlineCount", rs.getInt("airline_count"));
                route.put("routeCount", rs.getInt("route_count"));
                route.put("directCount", rs.getInt("direct_count"));
                results.add(route);
            }

        } catch (SQLException e) {
            log.error("Error fetching top routes", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Statistiques de connectivité réseau
     */
    public Map<String, Object> getConnectivityStats() {
        log.info("Fetching connectivity statistics");

        Map<String, Object> stats = new HashMap<>();

        String sql = """
            WITH airport_connectivity AS (
                SELECT 
                    a.id,
                    COUNT(DISTINCT r.id) as route_count
                FROM airports a
                LEFT JOIN routes r ON r.source_airport_id = a.id OR r.destination_airport_id = a.id
                GROUP BY a.id
            )
            SELECT 
                COUNT(*) as total_airports,
                COUNT(CASE WHEN route_count = 0 THEN 1 END) as isolated_airports,
                COUNT(CASE WHEN route_count BETWEEN 1 AND 10 THEN 1 END) as low_connectivity,
                COUNT(CASE WHEN route_count BETWEEN 11 AND 50 THEN 1 END) as medium_connectivity,
                COUNT(CASE WHEN route_count > 50 THEN 1 END) as high_connectivity,
                AVG(route_count) as avg_routes_per_airport,
                MAX(route_count) as max_routes
            FROM airport_connectivity
            """;

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            if (rs.next()) {
                stats.put("totalAirports", rs.getInt("total_airports"));
                stats.put("isolatedAirports", rs.getInt("isolated_airports"));
                stats.put("connectivityDistribution", Map.of(
                    "none", rs.getInt("isolated_airports"),
                    "low", rs.getInt("low_connectivity"),
                    "medium", rs.getInt("medium_connectivity"),
                    "high", rs.getInt("high_connectivity")
                ));
                stats.put("avgRoutesPerAirport", rs.getDouble("avg_routes_per_airport"));
                stats.put("maxRoutes", rs.getInt("max_routes"));
            }

        } catch (SQLException e) {
            log.error("Error fetching connectivity stats", e);
            throw new RuntimeException(e);
        }

        return stats;
    }

    private String getContinentName(String code) {
        return switch (code) {
            case "AF" -> "Africa";
            case "AN" -> "Antarctica";
            case "AS" -> "Asia";
            case "EU" -> "Europe";
            case "NA" -> "North America";
            case "OC" -> "Oceania";
            case "SA" -> "South America";
            default -> "Unknown";
        };
    }
}