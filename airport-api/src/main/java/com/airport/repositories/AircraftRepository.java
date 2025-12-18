package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.Aircraft;
import com.airport.models.AircraftDetailsResponse;
import com.airport.models.AircraftDetailsResponse.AircraftRoute;
import com.airport.models.AircraftDetailsResponse.AircraftStatistics;
import com.airport.models.AircraftDetailsResponse.TopAirline;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class AircraftRepository {
    private static final Logger log = LoggerFactory.getLogger(AircraftRepository.class);

    public List<Aircraft> findAircraft(int limit, int offset) {
        List<Aircraft> aircraft = new ArrayList<>();
        String sql = "SELECT id, name, iata_code, icao_code FROM aircraft ORDER BY name LIMIT ? OFFSET ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, limit);
            stmt.setInt(2, offset);
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                aircraft.add(mapAircraft(rs));
            }
        } catch (SQLException e) {
            log.error("Error finding aircraft", e);
            throw new RuntimeException(e);
        }
        return aircraft;
    }

    public List<Aircraft> searchAircraft(String query, int limit) {
        List<Aircraft> aircraft = new ArrayList<>();
        String sql = 
            "SELECT id, name, iata_code, icao_code FROM aircraft " +
            "WHERE LOWER(name) LIKE LOWER(?) OR UPPER(iata_code) = UPPER(?) OR UPPER(icao_code) = UPPER(?) " +
            "ORDER BY CASE WHEN UPPER(iata_code) = UPPER(?) THEN 1 WHEN UPPER(icao_code) = UPPER(?) THEN 2 ELSE 3 END, name LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            String likeQuery = "%" + query + "%";
            stmt.setString(1, likeQuery);
            stmt.setString(2, query);
            stmt.setString(3, query);
            stmt.setString(4, query);
            stmt.setString(5, query);
            stmt.setInt(6, limit);
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                aircraft.add(mapAircraft(rs));
            }
        } catch (SQLException e) {
            log.error("Error searching aircraft", e);
            throw new RuntimeException(e);
        }
        return aircraft;
    }

    public Aircraft findById(Integer id) {
        String sql = "SELECT id, name, iata_code, icao_code FROM aircraft WHERE id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, id);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) return mapAircraft(rs);
        } catch (SQLException e) {
            log.error("Error finding aircraft by id", e);
            throw new RuntimeException(e);
        }
        return null;
    }

    public AircraftDetailsResponse findDetailsById(Integer id) {
        Aircraft aircraft = findById(id);
        if (aircraft == null) return null;

        AircraftDetailsResponse response = new AircraftDetailsResponse();
        response.setAircraft(aircraft);
        response.setRoutes(findRoutesByAircraftId(id));
        response.setStatistics(calculateStatistics(id));
        response.setTopAirlines(findTopAirlinesByAircraftId(id));

        return response;
    }

    private List<AircraftRoute> findRoutesByAircraftId(Integer aircraftId) {
        String sql = 
            "SELECT DISTINCT " +
            "  r.id as route_id, " +
            "  r.airline_code, " +
            "  al.name as airline_name, " +
            "  al.id as airline_id, " +
            "  r.source_airport_code as source_code, " +
            "  src.name as source_name, " +
            "  src.municipality as source_city, " +
            "  r.destination_airport_code as destination_code, " +
            "  dst.name as destination_name, " +
            "  dst.municipality as destination_city, " +
            "  r.stops " +
            "FROM route_aircraft ra " +
            "JOIN routes r ON ra.route_id = r.id " +
            "JOIN airports src ON r.source_airport_id = src.id " +
            "JOIN airports dst ON r.destination_airport_id = dst.id " +
            "LEFT JOIN airlines al ON r.airline_id = al.id " +
            "WHERE ra.aircraft_id = ? " +
            "ORDER BY r.airline_code, r.source_airport_code, r.destination_airport_code " +
            "LIMIT 1000";

        List<AircraftRoute> routes = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, aircraftId);
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                AircraftRoute route = new AircraftRoute();
                route.setRouteId(rs.getInt("route_id"));
                route.setAirlineCode(rs.getString("airline_code"));
                route.setAirlineName(rs.getString("airline_name"));
                route.setSourceCode(rs.getString("source_code"));
                route.setSourceName(rs.getString("source_name"));
                route.setSourceCity(rs.getString("source_city"));
                route.setDestinationCode(rs.getString("destination_code"));
                route.setDestinationName(rs.getString("destination_name"));
                route.setDestinationCity(rs.getString("destination_city"));
                route.setStops(rs.getInt("stops"));
                route.setAirlineId(rs.getInt("airline_id"));
                routes.add(route);
            }
        } catch (SQLException e) {
            log.error("Error finding routes by aircraft id", e);
            throw new RuntimeException(e);
        }
        return routes;
    }

    private AircraftStatistics calculateStatistics(Integer aircraftId) {
        String sql = 
            "SELECT " +
            "  COUNT(DISTINCT r.id) as total_routes, " +
            "  COUNT(DISTINCT r.airline_id) as airlines_using, " +
            "  COUNT(DISTINCT src.iso_country) + COUNT(DISTINCT dst.iso_country) as countries_served, " +
            "  COUNT(DISTINCT r.source_airport_id) + COUNT(DISTINCT r.destination_airport_id) as airports_served " +
            "FROM route_aircraft ra " +
            "JOIN routes r ON ra.route_id = r.id " +
            "JOIN airports src ON r.source_airport_id = src.id " +
            "JOIN airports dst ON r.destination_airport_id = dst.id " +
            "WHERE ra.aircraft_id = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, aircraftId);
            ResultSet rs = stmt.executeQuery();
            
            if (rs.next()) {
                return new AircraftStatistics(
                    rs.getInt("total_routes"),
                    rs.getInt("airlines_using"),
                    rs.getInt("countries_served"),
                    rs.getInt("airports_served")
                );
            }
        } catch (SQLException e) {
            log.error("Error calculating aircraft statistics", e);
            throw new RuntimeException(e);
        }
        return new AircraftStatistics(0, 0, 0, 0);
    }

    private List<TopAirline> findTopAirlinesByAircraftId(Integer aircraftId) {
        String sql = 
            "SELECT " +
            "  al.id as airline_id, " +
            "  r.airline_code as code, " +
            "  al.name, " +
            "  COUNT(DISTINCT r.id) as count " +
            "FROM route_aircraft ra " +
            "JOIN routes r ON ra.route_id = r.id " +
            "LEFT JOIN airlines al ON r.airline_id = al.id " +
            "WHERE ra.aircraft_id = ? " +
            "GROUP BY r.airline_code, al.name, al.id " +
            "ORDER BY count DESC " +
            "LIMIT 20";

        List<TopAirline> topAirlines = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, aircraftId);
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                topAirlines.add(new TopAirline(
                    rs.getInt("airline_id"),
                    rs.getString("code"),
                    rs.getString("name"),
                    rs.getInt("count")
                ));
            }
        } catch (SQLException e) {
            log.error("Error finding top airlines by aircraft id", e);
            throw new RuntimeException(e);
        }
        return topAirlines;
    }

    public List<Map<String, Object>> findByRoute(Integer routeId) {
        String sql = 
            "SELECT a.id, a.name, a.iata_code, a.icao_code " +
            "FROM aircraft a JOIN route_aircraft ra ON ra.aircraft_id = a.id " +
            "WHERE ra.route_id = ? ORDER BY a.name";
        
        List<Map<String, Object>> aircraft = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, routeId);
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> ac = new HashMap<>();
                ac.put("id", rs.getInt("id"));
                ac.put("name", rs.getString("name"));
                ac.put("iataCode", rs.getString("iata_code"));
                ac.put("icaoCode", rs.getString("icao_code"));
                aircraft.add(ac);
            }
        } catch (SQLException e) {
            log.error("Error finding aircraft by route", e);
            throw new RuntimeException(e);
        }
        return aircraft;
    }

    public int countAircraft() {
        String sql = "SELECT COUNT(*) FROM aircraft";
        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {
            if (rs.next()) return rs.getInt(1);
        } catch (SQLException e) {
            log.error("Error counting aircraft", e);
            throw new RuntimeException(e);
        }
        return 0;
    }

    private Aircraft mapAircraft(ResultSet rs) throws SQLException {
        Aircraft aircraft = new Aircraft();
        aircraft.setId(rs.getInt("id"));
        aircraft.setName(rs.getString("name"));
        aircraft.setIataCode(rs.getString("iata_code"));
        aircraft.setIcaoCode(rs.getString("icao_code"));
        return aircraft;
    }
}