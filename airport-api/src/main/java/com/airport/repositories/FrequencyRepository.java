package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
public class FrequencyRepository {
    private static final Logger log = LoggerFactory.getLogger(FrequencyRepository.class);

    /**
     * Récupère toutes les fréquences d'un aéroport
     */
    public List<AirportFrequency> findByAirport(String ident) {
        List<AirportFrequency> frequencies = new ArrayList<>();
        String sql = 
            "SELECT id, airport_ref, airport_ident, type, description, frequency_mhz " +
            "FROM airport_frequencies " +
            "WHERE airport_ident = ? " +
            "ORDER BY " +
            "  CASE type " +
            "    WHEN 'TWR' THEN 1 " +
            "    WHEN 'GND' THEN 2 " +
            "    WHEN 'APP' THEN 3 " +
            "    WHEN 'DEP' THEN 4 " +
            "    WHEN 'ATIS' THEN 5 " +
            "    ELSE 6 " +
            "  END, frequency_mhz";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, ident);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                frequencies.add(mapFrequency(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding frequencies for airport: " + ident, e);
            throw new RuntimeException(e);
        }

        return frequencies;
    }

    /**
     * Recherche fréquences par type
     */
    public List<AirportFrequency> findByType(String type, int limit) {
        List<AirportFrequency> frequencies = new ArrayList<>();
        String sql = 
            "SELECT f.id, f.airport_ref, f.airport_ident, f.type, f.description, " +
            "f.frequency_mhz, a.name as airport_name, a.municipality " +
            "FROM airport_frequencies f " +
            "JOIN airports a ON a.ident = f.airport_ident " +
            "WHERE UPPER(f.type) = UPPER(?) " +
            "ORDER BY f.frequency_mhz " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, type);
            stmt.setInt(2, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                frequencies.add(mapFrequency(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding frequencies by type", e);
            throw new RuntimeException(e);
        }

        return frequencies;
    }

    /**
     * Recherche par gamme de fréquences
     */
    public List<AirportFrequency> findByFrequencyRange(
            double minMhz, double maxMhz, int limit) {
        List<AirportFrequency> frequencies = new ArrayList<>();
        String sql = 
            "SELECT f.id, f.airport_ref, f.airport_ident, f.type, f.description, " +
            "f.frequency_mhz, a.name as airport_name " +
            "FROM airport_frequencies f " +
            "JOIN airports a ON a.id = f.airport_ref " +
            "WHERE f.frequency_mhz BETWEEN ? AND ? " +
            "ORDER BY f.frequency_mhz " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setDouble(1, minMhz);
            stmt.setDouble(2, maxMhz);
            stmt.setInt(3, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                frequencies.add(mapFrequency(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding frequencies by range", e);
            throw new RuntimeException(e);
        }

        return frequencies;
    }

    /**
     * Compte fréquences d'un aéroport
     */
    public int countByAirport(String ident) {
        String sql = "SELECT COUNT(*) FROM airport_frequencies WHERE airport_ident = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, ident);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting frequencies", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * Distribution des types de fréquences
     */
    public List<java.util.Map<String, Object>> getTypeDistribution() {
        String sql = 
            "SELECT type, COUNT(*) as count " +
            "FROM airport_frequencies " +
            "GROUP BY type " +
            "ORDER BY count DESC";

        List<java.util.Map<String, Object>> distribution = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            while (rs.next()) {
                java.util.Map<String, Object> item = new java.util.HashMap<>();
                item.put("type", rs.getString("type"));
                item.put("count", rs.getInt("count"));
                distribution.add(item);
            }

        } catch (SQLException e) {
            log.error("Error fetching frequency type distribution", e);
            throw new RuntimeException(e);
        }

        return distribution;
    }

    private AirportFrequency mapFrequency(ResultSet rs) throws SQLException {
        AirportFrequency freq = new AirportFrequency();
        freq.setId(rs.getInt("id"));
        freq.setAirportRef(rs.getInt("airport_ref"));
        freq.setAirportIdent(rs.getString("airport_ident"));
        freq.setType(rs.getString("type"));
        freq.setDescription(rs.getString("description"));
        freq.setFrequencyMhz(rs.getBigDecimal("frequency_mhz"));
        return freq;
    }
    public List<AirportFrequency> searchFrequencies(
    String type, Double minFrequency, Double maxFrequency,
    String airport, int limit, int offset
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder(
            "SELECT f.*, a.name as airport_name, a.ident as airport_ident, " +
            "a.iata_code, a.icao_code, a.municipality " +
            "FROM airport_frequencies f " +
            "JOIN airports a ON a.ident = f.airport_ident " +
            "WHERE 1=1 "
        );
        
        if (type != null && !type.isBlank()) 
            sql.append("AND UPPER(f.type) = UPPER(?) ");
        if (minFrequency != null) 
            sql.append("AND f.frequency_mhz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND f.frequency_mhz <= ? ");
        if (airport != null && !airport.isBlank()) 
            sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
        
        sql.append("ORDER BY f.frequency_mhz LIMIT ? OFFSET ?");
        
        List<AirportFrequency> frequencies = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (minFrequency != null) 
                stmt.setDouble(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setDouble(paramIndex++, maxFrequency);
            if (airport != null && !airport.isBlank()) {
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
            }
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);
            
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                AirportFrequency freq = mapFrequency(rs);
                // Informations supplémentaires
                frequencies.add(freq);
            }
        }
        
        return frequencies;
    }

/**
 * Compte les fréquences avec filtres
 */
    public int countFrequencies(
        String type, Double minFrequency, Double maxFrequency, String airport
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder(
            "SELECT COUNT(*) FROM airport_frequencies f " +
            "JOIN airports a ON a.ident = f.airport_ident " +
            "WHERE 1=1 "
        );
        
        if (type != null && !type.isBlank()) 
            sql.append("AND UPPER(f.type) = UPPER(?) ");
        if (minFrequency != null) 
            sql.append("AND f.frequency_mhz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND f.frequency_mhz <= ? ");
        if (airport != null && !airport.isBlank()) 
            sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (minFrequency != null) 
                stmt.setDouble(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setDouble(paramIndex++, maxFrequency);
            if (airport != null && !airport.isBlank()) {
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
            }
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }
        }
        
        return 0;
    }



    public List<Map<String, Object>> getFrequencyTypes() throws SQLException {
        String sql = "SELECT type, COUNT(*) as count " +
                     "FROM airport_frequencies " +
                     "WHERE type IS NOT NULL AND TRIM(type) != '' " +
                     "GROUP BY type " +
                     "ORDER BY count DESC";
        
        List<Map<String, Object>> types = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            
            while (rs.next()) {
                Map<String, Object> type = new HashMap<>();
                type.put("value", rs.getString("type"));
                type.put("label", rs.getString("type"));
                type.put("count", rs.getInt("count"));
                types.add(type);
            }
        }
        
        return types;
    }
    
    public List<Map<String, Object>> getFrequencyStats() throws SQLException {
        String sql = "SELECT type, COUNT(*) as count, " +
                     "MIN(frequency_mhz) as min_freq, MAX(frequency_mhz) as max_freq " +
                     "FROM airport_frequencies " +
                     "WHERE type IS NOT NULL AND TRIM(type) != '' " +
                     "GROUP BY type " +
                     "ORDER BY count DESC";
        
        List<Map<String, Object>> stats = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            
            while (rs.next()) {
                Map<String, Object> stat = new HashMap<>();
                stat.put("type", rs.getString("type"));
                stat.put("count", rs.getInt("count"));
                stat.put("minFreq", rs.getDouble("min_freq"));
                stat.put("maxFreq", rs.getDouble("max_freq"));
                stats.add(stat);
            }
        }
        
        return stats;
    }
    
    public List<AirportFrequency> searchFrequencies(
        String type, Double minFrequency, Double maxFrequency,
        String airport, String description, int limit, int offset
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder(
            "SELECT af.*, a.name as airport_name, a.ident as airport_ident, " +
            "a.iata_code, a.icao_code, a.municipality, a.elevation_ft as airport_elevation " +
            "FROM airport_frequencies af " +
            "JOIN airports a ON a.id = af.airport_ref " +
            "WHERE 1=1 "
        );
        
        if (type != null && !type.isBlank()) 
            sql.append("AND af.type = ? ");
        if (minFrequency != null) 
            sql.append("AND af.frequency_mhz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND af.frequency_mhz <= ? ");
        if (airport != null && !airport.isBlank()) 
            sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
        if (description != null && !description.isBlank()) 
            sql.append("AND LOWER(af.description) LIKE LOWER(?) ");
        
        sql.append("ORDER BY af.frequency_mhz ASC LIMIT ? OFFSET ?");
        
        List<AirportFrequency> frequencies = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (minFrequency != null) 
                stmt.setDouble(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setDouble(paramIndex++, maxFrequency);
            if (airport != null && !airport.isBlank()) {
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
            }
            if (description != null && !description.isBlank()) 
                stmt.setString(paramIndex++, "%" + description + "%");
            
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);
            
            ResultSet rs = stmt.executeQuery();
            
            while (rs.next()) {
                AirportFrequency frequency = mapFrequency(rs);
                // Ajouter les informations supplémentaires de l'aéroport
                frequency.setAirportIdent(rs.getString("airport_ident"));
                // Vous pouvez étendre le modèle AirportFrequency pour inclure ces champs si besoin
                frequencies.add(frequency);
            }
        }
        
        return frequencies;
    }
    
    public int countFrequencies(
        String type, Double minFrequency, Double maxFrequency,
        String airport, String description
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder(
            "SELECT COUNT(*) " +
            "FROM airport_frequencies af " +
            "JOIN airports a ON a.id = af.airport_ref " +
            "WHERE 1=1 "
        );
        
        if (type != null && !type.isBlank()) 
            sql.append("AND af.type = ? ");
        if (minFrequency != null) 
            sql.append("AND af.frequency_mhz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND af.frequency_mhz <= ? ");
        if (airport != null && !airport.isBlank()) 
            sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
        if (description != null && !description.isBlank()) 
            sql.append("AND LOWER(af.description) LIKE LOWER(?) ");
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (minFrequency != null) 
                stmt.setDouble(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setDouble(paramIndex++, maxFrequency);
            if (airport != null && !airport.isBlank()) {
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
                stmt.setString(paramIndex++, airport);
            }
            if (description != null && !description.isBlank()) 
                stmt.setString(paramIndex++, "%" + description + "%");
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }
        }
        
        return 0;
    }
}
