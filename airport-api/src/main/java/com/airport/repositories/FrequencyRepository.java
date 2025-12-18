package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;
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
}
