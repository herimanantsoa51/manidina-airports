package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.sql.*;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// ============= RUNWAY REPOSITORY =============
public class RunwayRepository {
    private static final Logger log = LoggerFactory.getLogger(RunwayRepository.class);

    /**
     * Récupère toutes les pistes d'un aéroport
     */
    public List<Runway> searchRunways(
    String surface, Integer minLength, Integer maxLength,
    Integer minWidth, Integer maxWidth, Boolean lighted,
    Boolean closed, String airport, Integer minHeading, Integer maxHeading,
    Boolean showParallel, Boolean showCrossing, Integer angleTolerance,
    int limit, int offset
) throws SQLException {
    
    // Version simplifiée sans CTE - plus facile à maintenir
    StringBuilder sql = new StringBuilder(
        "SELECT r.*, a.name as airport_name, a.ident as airport_ident, " +
        "a.iata_code, a.icao_code, a.municipality, a.iso_country, " +
        "r.le_heading_degt, r.he_heading_degt, " +
        "COUNT(DISTINCT r2.id) FILTER (WHERE " +
        "  r2.airport_ref = r.airport_ref AND " +
        "  r2.id != r.id AND " +
        "  ABS(r2.le_heading_degt - r.le_heading_degt) <= ? " +
        ") as parallel_count, " +
        "COUNT(DISTINCT r2.id) FILTER (WHERE " +
        "  r2.airport_ref = r.airport_ref AND " +
        "  r2.id != r.id AND " +
        "  ABS(ABS(r2.le_heading_degt - r.le_heading_degt) - 90) <= ? " +
        ") as crossing_count " +
        "FROM runways r " +
        "JOIN airports a ON a.id = r.airport_ref " +
        "LEFT JOIN runways r2 ON r2.airport_ref = r.airport_ref AND r2.id != r.id " +
        "WHERE 1=1 "
    );
    
    // Filtres de base
    if (surface != null && !surface.isBlank()) 
        sql.append("AND UPPER(r.surface) = UPPER(?) ");
    if (minLength != null) 
        sql.append("AND r.length_ft >= ? ");
    if (maxLength != null) 
        sql.append("AND r.length_ft <= ? ");
    if (minWidth != null) 
        sql.append("AND r.width_ft >= ? ");
    if (maxWidth != null) 
        sql.append("AND r.width_ft <= ? ");
    if (lighted != null) 
        sql.append("AND r.lighted = ? ");
    if (closed != null) 
        sql.append("AND r.closed = ? ");
    if (airport != null && !airport.isBlank()) 
        sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
    
    // Filtres par heading
    if (minHeading != null || maxHeading != null) {
        sql.append("AND (");
        if (minHeading != null && maxHeading != null) {
            sql.append("(r.le_heading_degt BETWEEN ? AND ?) OR (r.he_heading_degt BETWEEN ? AND ?)");
        } else if (minHeading != null) {
            sql.append("r.le_heading_degt >= ? OR r.he_heading_degt >= ?");
        } else if (maxHeading != null) {
            sql.append("r.le_heading_degt <= ? OR r.he_heading_degt <= ?");
        }
        sql.append(") ");
    }
    
    // Group by
    sql.append("GROUP BY r.id, a.id, r.airport_ref, a.name, a.ident, a.iata_code, a.icao_code, " +
               "a.municipality, a.iso_country, r.le_heading_degt, r.he_heading_degt ");
    
    // HAVING pour les filtres avancés
    if (showParallel || showCrossing) {
        sql.append("HAVING 1=1 ");
        if (showParallel) {
            sql.append("AND COUNT(DISTINCT r2.id) FILTER (WHERE " +
                       "r2.airport_ref = r.airport_ref AND " +
                       "r2.id != r.id AND " +
                       "ABS(r2.le_heading_degt - r.le_heading_degt) <= ?) > 0 ");
        }
        if (showCrossing) {
            sql.append("AND COUNT(DISTINCT r2.id) FILTER (WHERE " +
                       "r2.airport_ref = r.airport_ref AND " +
                       "r2.id != r.id AND " +
                       "ABS(ABS(r2.le_heading_degt - r.le_heading_degt) - 90) <= ?) > 0 ");
        }
    }
    
    sql.append("ORDER BY r.length_ft DESC NULLS LAST LIMIT ? OFFSET ?");
    
    List<Runway> runways = new ArrayList<>();
    
    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
        
        int paramIndex = 1;
        int tolerance = angleTolerance != null ? angleTolerance : 5;
        
        // Paramètres pour les fonctions FILTER (doivent être avant les autres paramètres)
        stmt.setInt(paramIndex++, tolerance);  // Pour parallel_count
        stmt.setInt(paramIndex++, tolerance);  // Pour crossing_count
        
        // Paramètres WHERE
        if (surface != null && !surface.isBlank()) 
            stmt.setString(paramIndex++, surface);
        if (minLength != null) 
            stmt.setInt(paramIndex++, minLength);
        if (maxLength != null) 
            stmt.setInt(paramIndex++, maxLength);
        if (minWidth != null) 
            stmt.setInt(paramIndex++, minWidth);
        if (maxWidth != null) 
            stmt.setInt(paramIndex++, maxWidth);
        if (lighted != null) 
            stmt.setBoolean(paramIndex++, lighted);
        if (closed != null) 
            stmt.setBoolean(paramIndex++, closed);
        if (airport != null && !airport.isBlank()) {
            stmt.setString(paramIndex++, airport);
            stmt.setString(paramIndex++, airport);
            stmt.setString(paramIndex++, airport);
        }
        if (minHeading != null && maxHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
        } else if (minHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
        } else if (maxHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
        }
        
        // Paramètres HAVING
        if (showParallel) {
            stmt.setInt(paramIndex++, tolerance);
        }
        if (showCrossing) {
            stmt.setInt(paramIndex++, tolerance);
        }
        
        stmt.setInt(paramIndex++, limit);
        stmt.setInt(paramIndex++, offset);
        
        log.debug("SQL Query: {}", sql.toString());
        log.debug("Parameters: tolerance={}, surface={}, airport={}", tolerance, surface, airport);
        
        ResultSet rs = stmt.executeQuery();
        
        while (rs.next()) {
            Runway runway = mapRunway(rs);
            // Ajouter les informations supplémentaires
            runway.setAirportName(rs.getString("airport_name"));
            runway.setAirportIdent(rs.getString("airport_ident"));
            runway.setIataCode(rs.getString("iata_code"));
            runway.setIcaoCode(rs.getString("icao_code"));
            runway.setParallelCount(rs.getInt("parallel_count"));
            runway.setCrossingCount(rs.getInt("crossing_count"));
            
            // Calculer isParallel et isCrossing
            runway.setIsParallel(rs.getInt("parallel_count") > 0);
            runway.setIsCrossing(rs.getInt("crossing_count") > 0);
            
            runways.add(runway);
        }
        
        log.info("Found {} runways", runways.size());
        
    } catch (SQLException e) {
        log.error("Error in searchRunways - SQL: {}", sql.toString(), e);
        throw e;
    }
    
    return runways;
}

public int countRunways(
    String surface, Integer minLength, Integer maxLength,
    Integer minWidth, Integer maxWidth, Boolean lighted,
    Boolean closed, String airport, Integer minHeading, Integer maxHeading,
    Boolean showParallel, Boolean showCrossing, Integer angleTolerance
) throws SQLException {
    
    // Version simplifiée pour le count
    StringBuilder sql = new StringBuilder(
        "SELECT COUNT(DISTINCT r.id) " +
        "FROM runways r " +
        "JOIN airports a ON a.id = r.airport_ref " +
        "LEFT JOIN runways r2 ON r2.airport_ref = r.airport_ref AND r2.id != r.id " +
        "WHERE 1=1 "
    );
    
    // Filtres de base
    if (surface != null && !surface.isBlank()) 
        sql.append("AND UPPER(r.surface) = UPPER(?) ");
    if (minLength != null) 
        sql.append("AND r.length_ft >= ? ");
    if (maxLength != null) 
        sql.append("AND r.length_ft <= ? ");
    if (minWidth != null) 
        sql.append("AND r.width_ft >= ? ");
    if (maxWidth != null) 
        sql.append("AND r.width_ft <= ? ");
    if (lighted != null) 
        sql.append("AND r.lighted = ? ");
    if (closed != null) 
        sql.append("AND r.closed = ? ");
    if (airport != null && !airport.isBlank()) 
        sql.append("AND (a.ident = ? OR a.iata_code = ? OR a.icao_code = ?) ");
    
    // Filtres par heading
    if (minHeading != null || maxHeading != null) {
        sql.append("AND (");
        if (minHeading != null && maxHeading != null) {
            sql.append("(r.le_heading_degt BETWEEN ? AND ?) OR (r.he_heading_degt BETWEEN ? AND ?)");
        } else if (minHeading != null) {
            sql.append("r.le_heading_degt >= ? OR r.he_heading_degt >= ?");
        } else if (maxHeading != null) {
            sql.append("r.le_heading_degt <= ? OR r.he_heading_degt <= ?");
        }
        sql.append(") ");
    }
    
    // Conditions pour parallèles/croisées
    int tolerance = angleTolerance != null ? angleTolerance : 5;
    if (showParallel || showCrossing) {
        sql.append("AND (");
        List<String> conditions = new ArrayList<>();
        if (showParallel) {
            conditions.add("EXISTS (SELECT 1 FROM runways r2 WHERE " +
                          "r2.airport_ref = r.airport_ref AND " +
                          "r2.id != r.id AND " +
                          "ABS(r2.le_heading_degt - r.le_heading_degt) <= ?)");
        }
        if (showCrossing) {
            conditions.add("EXISTS (SELECT 1 FROM runways r2 WHERE " +
                          "r2.airport_ref = r.airport_ref AND " +
                          "r2.id != r.id AND " +
                          "ABS(ABS(r2.le_heading_degt - r.le_heading_degt) - 90) <= ?)");
        }
        sql.append(String.join(" OR ", conditions));
        sql.append(") ");
    }
    
    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
        
        int paramIndex = 1;
        
        // Paramètres WHERE
        if (surface != null && !surface.isBlank()) 
            stmt.setString(paramIndex++, surface);
        if (minLength != null) 
            stmt.setInt(paramIndex++, minLength);
        if (maxLength != null) 
            stmt.setInt(paramIndex++, maxLength);
        if (minWidth != null) 
            stmt.setInt(paramIndex++, minWidth);
        if (maxWidth != null) 
            stmt.setInt(paramIndex++, maxWidth);
        if (lighted != null) 
            stmt.setBoolean(paramIndex++, lighted);
        if (closed != null) 
            stmt.setBoolean(paramIndex++, closed);
        if (airport != null && !airport.isBlank()) {
            stmt.setString(paramIndex++, airport);
            stmt.setString(paramIndex++, airport);
            stmt.setString(paramIndex++, airport);
        }
        if (minHeading != null && maxHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
        } else if (minHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(minHeading));
        } else if (maxHeading != null) {
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
            stmt.setBigDecimal(paramIndex++, BigDecimal.valueOf(maxHeading));
        }
        
        // Paramètres pour parallèles/croisées
        if (showParallel) {
            stmt.setInt(paramIndex++, tolerance);
        }
        if (showCrossing) {
            stmt.setInt(paramIndex++, tolerance);
        }
        
        ResultSet rs = stmt.executeQuery();
        if (rs.next()) {
            return rs.getInt(1);
        }
    }
    
    return 0;
}
    public List<Runway> findByAirport(String ident) {
        List<Runway> runways = new ArrayList<>();
        String sql = 
            "SELECT id, airport_ref, airport_ident, length_ft, width_ft, surface, " +
            "lighted, closed, le_ident, le_latitude_deg, le_longitude_deg, " +
            "le_elevation_ft, le_heading_degt, le_displaced_threshold_ft, " +
            "he_ident, he_latitude_deg, he_longitude_deg, he_elevation_ft, " +
            "he_heading_degt, he_displaced_threshold_ft " +
            "FROM runways " +
            "WHERE airport_ident = ? " +
            "ORDER BY length_ft DESC NULLS LAST";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, ident);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                runways.add(mapRunway(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding runways for airport: " + ident, e);
            throw new RuntimeException(e);
        }

        return runways;
    }

    /**
     * Recherche pistes par longueur minimale
     */
    public List<Runway> findByMinLength(int minLengthFt, int limit) {
        List<Runway> runways = new ArrayList<>();
        String sql = 
            "SELECT r.id, r.airport_ref, r.airport_ident, r.length_ft, r.width_ft, " +
            "r.surface, r.lighted, r.closed, r.le_ident, r.le_latitude_deg, " +
            "r.le_longitude_deg, r.le_elevation_ft, r.le_heading_degt, " +
            "r.le_displaced_threshold_ft, r.he_ident, r.he_latitude_deg, " +
            "r.he_longitude_deg, r.he_elevation_ft, r.he_heading_degt, " +
            "r.he_displaced_threshold_ft, " +
            "a.name as airport_name, a.municipality " +
            "FROM runways r " +
            "JOIN airports a ON a.ident = r.airport_ident " +
            "WHERE r.length_ft >= ? AND r.closed = false " +
            "ORDER BY r.length_ft DESC " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, minLengthFt);
            stmt.setInt(2, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                runways.add(mapRunway(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding runways by min length", e);
            throw new RuntimeException(e);
        }

        return runways;
    }

    /**
     * Recherche pistes par type de surface
     */
    public List<Runway> findBySurface(String surface, int limit) {
        List<Runway> runways = new ArrayList<>();
        String sql = 
            "SELECT r.id, r.airport_ref, r.airport_ident, r.length_ft, r.width_ft, " +
            "r.surface, r.lighted, r.closed, r.le_ident, r.le_latitude_deg, " +
            "r.le_longitude_deg, r.le_elevation_ft, r.le_heading_degt, " +
            "r.le_displaced_threshold_ft, r.he_ident, r.he_latitude_deg, " +
            "r.he_longitude_deg, r.he_elevation_ft, r.he_heading_degt, " +
            "r.he_displaced_threshold_ft " +
            "FROM runways r " +
            "WHERE LOWER(r.surface) LIKE LOWER(?) " +
            "ORDER BY r.length_ft DESC " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, "%" + surface + "%");
            stmt.setInt(2, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                runways.add(mapRunway(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding runways by surface", e);
            throw new RuntimeException(e);
        }

        return runways;
    }

    /**
     * Compte les pistes d'un aéroport
     */
    public int countByAirport(String ident) {
        String sql = "SELECT COUNT(*) FROM runways WHERE airport_ident = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, ident);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting runways", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * Statistiques globales des pistes
     */
    public java.util.Map<String, Object> getRunwayStats() {
        String sql = 
            "SELECT " +
            "  COUNT(*) as total_runways, " +
            "  COUNT(CASE WHEN lighted = true THEN 1 END) as lighted_count, " +
            "  COUNT(CASE WHEN closed = true THEN 1 END) as closed_count, " +
            "  AVG(length_ft) as avg_length, " +
            "  MAX(length_ft) as max_length, " +
            "  MIN(length_ft) as min_length, " +
            "  COUNT(DISTINCT surface) as surface_types " +
            "FROM runways WHERE length_ft IS NOT NULL";

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            if (rs.next()) {
                java.util.Map<String, Object> stats = new java.util.HashMap<>();
                stats.put("totalRunways", rs.getInt("total_runways"));
                stats.put("lightedCount", rs.getInt("lighted_count"));
                stats.put("closedCount", rs.getInt("closed_count"));
                stats.put("avgLength", rs.getInt("avg_length"));
                stats.put("maxLength", rs.getInt("max_length"));
                stats.put("minLength", rs.getInt("min_length"));
                stats.put("surfaceTypes", rs.getInt("surface_types"));
                return stats;
            }

        } catch (SQLException e) {
            log.error("Error fetching runway stats", e);
            throw new RuntimeException(e);
        }

        return new java.util.HashMap<>();
    }
    public Runway getById(int id){
        Runway runway = new Runway();
        String sql = "SELECT * FROM runways WHERE id = ?";
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, id);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                runway = mapRunway(rs);
            }

        } catch (SQLException e) {
            log.error("Error fetching runway by id", e);
            throw new RuntimeException("DATABASE_ERROR", e);
        }
        
        return runway;
    }
    public List<Map<String, Object>> getSurfaceTypes() throws SQLException {
        String sql = "SELECT UPPER(surface) as surface_type, COUNT(*) as count " +
                    "FROM runways " +
                    "WHERE surface IS NOT NULL AND TRIM(surface) != '' " +
                    "GROUP BY UPPER(surface) " +
                    "ORDER BY count DESC";
        
        List<Map<String, Object>> surfaces = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql);
            ResultSet rs = stmt.executeQuery()) {
            
            while (rs.next()) {
                Map<String, Object> surface = new HashMap<>();
                surface.put("value", rs.getString("surface_type"));
                surface.put("label", rs.getString("surface_type"));
                surface.put("count", rs.getInt("count"));
                surfaces.add(surface);
            }
        }
        
        return surfaces;
    }

   
    private Runway mapRunway(ResultSet rs) throws SQLException {
        Runway runway = new Runway();
        runway.setId(rs.getInt("id"));
        runway.setAirportRef(rs.getInt("airport_ref"));
        runway.setAirportIdent(rs.getString("airport_ident"));
        runway.setLengthFt((Integer) rs.getObject("length_ft"));
        runway.setWidthFt((Integer) rs.getObject("width_ft"));
        runway.setSurface(rs.getString("surface"));
        runway.setLighted(rs.getBoolean("lighted"));
        runway.setClosed(rs.getBoolean("closed"));
        runway.setLeIdent(rs.getString("le_ident"));
        runway.setLeLatitudeDeg(rs.getBigDecimal("le_latitude_deg"));
        runway.setLeLongitudeDeg(rs.getBigDecimal("le_longitude_deg"));
        runway.setLeElevationFt((Integer) rs.getObject("le_elevation_ft"));
        runway.setLeHeadingDegt(rs.getBigDecimal("le_heading_degt"));
        runway.setLeDisplacedThresholdFt((Integer) rs.getObject("le_displaced_threshold_ft"));
        runway.setHeIdent(rs.getString("he_ident"));
        runway.setHeLatitudeDeg(rs.getBigDecimal("he_latitude_deg"));
        runway.setHeLongitudeDeg(rs.getBigDecimal("he_longitude_deg"));
        runway.setHeElevationFt((Integer) rs.getObject("he_elevation_ft"));
        runway.setHeHeadingDegt(rs.getBigDecimal("he_heading_degt"));
        runway.setHeDisplacedThresholdFt((Integer) rs.getObject("he_displaced_threshold_ft"));
        return runway;
    }
}