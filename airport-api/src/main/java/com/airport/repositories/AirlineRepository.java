package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

// ============= AIRLINE REPOSITORY =============
public class AirlineRepository {
    private static final Logger log = LoggerFactory.getLogger(AirlineRepository.class);

    /**
     * Liste des compagnies avec filtres
     */
    public List<Airline> findAirlines(Boolean active, String country, 
                                      String sortBy, int limit, int offset) {
        List<Airline> airlines = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, name, alias, iata_code, icao_code, " +
            "callsign, country, active FROM airlines WHERE 1=1"
        );

        if (active != null) {
            sql.append(" AND active = ?");
        }
        if (country != null && !country.isBlank()) {
            sql.append(" AND country = ?");
        }

        // Tri
        String validSorts = "name,country,iata_code,icao_code";
        if (validSorts.contains(sortBy)) {
            sql.append(" ORDER BY ").append(sortBy);
        } else {
            sql.append(" ORDER BY name");
        }

        sql.append(" LIMIT ? OFFSET ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (active != null) stmt.setBoolean(paramIndex++, active);
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                airlines.add(mapAirline(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding airlines", e);
            throw new RuntimeException(e);
        }

        return airlines;
    }

    /**
     * Recherche textuelle de compagnies
     */
    public List<Airline> searchAirlines(String query, int limit) {
        List<Airline> airlines = new ArrayList<>();
        String sql = 
            "SELECT id, name, alias, iata_code, icao_code, " +
            "callsign, country, active FROM airlines " +
            "WHERE LOWER(name) LIKE LOWER(?) " +
            "   OR LOWER(alias) LIKE LOWER(?) " +
            "   OR UPPER(iata_code) = UPPER(?) " +
            "   OR UPPER(icao_code) = UPPER(?) " +
            "   OR LOWER(callsign) LIKE LOWER(?) " +
            "ORDER BY " +
            "  CASE " +
            "    WHEN UPPER(iata_code) = UPPER(?) THEN 1 " +
            "    WHEN UPPER(icao_code) = UPPER(?) THEN 2 " +
            "    WHEN LOWER(name) LIKE LOWER(?) THEN 3 " +
            "    ELSE 4 " +
            "  END, active DESC, name " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            String likeQuery = "%" + query + "%";
            stmt.setString(1, likeQuery);
            stmt.setString(2, likeQuery);
            stmt.setString(3, query);
            stmt.setString(4, query);
            stmt.setString(5, likeQuery);
            stmt.setString(6, query);
            stmt.setString(7, query);
            stmt.setString(8, likeQuery);
            stmt.setInt(9, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                airlines.add(mapAirline(rs));
            }

        } catch (SQLException e) {
            log.error("Error searching airlines", e);
            throw new RuntimeException(e);
        }

        return airlines;
    }

    /**
     * Récupère une compagnie par ID
     */
    public Airline findById(Integer id) {
        String sql = 
            "SELECT id, name, alias, iata_code, icao_code, " +
            "callsign, country, active FROM airlines WHERE id = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, id);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return mapAirline(rs);
            }

        } catch (SQLException e) {
            log.error("Error finding airline by id", e);
            throw new RuntimeException(e);
        }

        return null;
    }

    /**
     * Compte les compagnies
     */
    public int countAirlines(Boolean active, String country) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM airlines WHERE 1=1");

        if (active != null) sql.append(" AND active = ?");
        if (country != null && !country.isBlank()) sql.append(" AND country = ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (active != null) stmt.setBoolean(paramIndex++, active);
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);

            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting airlines", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    private Airline mapAirline(ResultSet rs) throws SQLException {
        Airline airline = new Airline();
        airline.setId(rs.getInt("id"));
        airline.setName(rs.getString("name"));
        airline.setAlias(rs.getString("alias"));
        airline.setIataCode(rs.getString("iata_code"));
        airline.setIcaoCode(rs.getString("icao_code"));
        airline.setCallsign(rs.getString("callsign"));
        airline.setCountry(rs.getString("country"));
        airline.setActive(rs.getBoolean("active"));
        return airline;
    }
}