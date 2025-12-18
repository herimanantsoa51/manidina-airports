package com.airport.repositories;
import com.airport.config.DatabaseConfig;
import com.airport.models.Country;

import java.sql.*;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class CountryRepository {
    public List<Country> getCountries(String continent, String sortBy,Integer limit,Integer offset) throws SQLException {
        List<Country> countries = new ArrayList<>();
        List<String> allowedSort = List.of("name","iso_code","continent");
        String orderBy = allowedSort.contains(sortBy) ? sortBy :"name";

        StringBuilder sql = new StringBuilder("SELECT * FROM countries");
        if(continent != null && !continent.isEmpty()){
            sql.append(" WHERE continent = (? CAST continent_enum)");
        }
        sql.append(" ORDER BY ").append(orderBy);
        if (limit!=null) {
            sql.append(" LIMIT ").append(limit);
        }
        if (offset != null) {
            sql.append(" OFFSET ").append(offset);
        }
        
        try (Connection conn = DatabaseConfig.getConnection()){
            PreparedStatement stmt = conn.prepareStatement(sql.toString());
         
            if (continent != null && !continent.isEmpty()) {
                stmt.setString(1, continent);
            }
            try(ResultSet rs = stmt.executeQuery()){
                while(rs.next()){
                    countries.add(new Country(
                        rs.getInt("Id"),
                        rs.getString("iso_code"),
                        rs.getString("name"),
                        rs.getString("continent"),
                        rs.getString("wikipedia_link"),
                        rs.getString("keywords"),
                        rs.getString("dafif_code")
                    ));
                }
            }
        } 
        return (countries);
    }
     public Country findByIsoCode(String isoCode) throws SQLException {
        String sql = "SELECT * FROM countries WHERE iso_code = ?";
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, isoCode);
            ResultSet rs = stmt.executeQuery();
            
            if (rs.next()) {
                return new Country(
                    rs.getInt("id"),
                    rs.getString("iso_code"),
                    rs.getString("name"),
                    rs.getString("continent"),
                    rs.getString("wikipedia_link"),
                    rs.getString("keywords"),
                    rs.getString("dafif_code")
                );
            }
        }
        return null;
    }

    public Map<String, Object> getCountryStats(String isoCode) throws SQLException {
        String sql = 
            "SELECT " +
            "  (SELECT COUNT(*) FROM airports WHERE iso_country = ?) as total_airports, " +
            "  (SELECT COUNT(*) FROM airports WHERE iso_country = ? AND scheduled_service = true) as scheduled_airports, " +
            "  (SELECT COUNT(*) FROM regions WHERE iso_country = ?) as total_regions, " +
            "  (SELECT COUNT(DISTINCT r.airline_id) FROM routes r " +
            "   JOIN airports src ON src.id = r.source_airport_id " +
            "   WHERE src.iso_country = ?) as airlines_count, " +
            "  (SELECT COUNT(*) FROM runways rw " +
            "   JOIN airports a ON a.id = rw.airport_ref " +
            "   WHERE a.iso_country = ?) as runways_count";
        
        Map<String, Object> stats = new LinkedHashMap<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, isoCode);
            stmt.setString(2, isoCode);
            stmt.setString(3, isoCode);
            stmt.setString(4, isoCode);
            stmt.setString(5, isoCode);
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                stats.put("totalAirports", rs.getInt("total_airports"));
                stats.put("scheduledAirports", rs.getInt("scheduled_airports"));
                stats.put("totalRegions", rs.getInt("total_regions"));
                stats.put("airlinesCount", rs.getInt("airlines_count"));
                stats.put("runwaysCount", rs.getInt("runways_count"));
            }
        }
        
        return stats;
    }

    public List<Map<String, Object>> getTopAirlinesInCountry(String isoCode, int limit) throws SQLException {
        String sql = 
            "SELECT al.id, al.name, al.iata_code, al.icao_code, COUNT(DISTINCT r.id) as route_count " +
            "FROM airlines al " +
            "JOIN routes r ON r.airline_id = al.id " +
            "JOIN airports src ON src.id = r.source_airport_id " +
            "WHERE src.iso_country = ? AND al.active = true " +
            "GROUP BY al.id, al.name, al.iata_code, al.icao_code " +
            "ORDER BY route_count DESC " +
            "LIMIT ?";
        
        List<Map<String, Object>> airlines = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            
            stmt.setString(1, isoCode);
            stmt.setInt(2, limit);
            
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> airline = new LinkedHashMap<>();
                airline.put("id", rs.getInt("id"));
                airline.put("name", rs.getString("name"));
                airline.put("iataCode", rs.getString("iata_code"));
                airline.put("icaoCode", rs.getString("icao_code"));
                airline.put("routeCount", rs.getInt("route_count"));
                airlines.add(airline);
            }
        }
        
        return airlines;
    }

}