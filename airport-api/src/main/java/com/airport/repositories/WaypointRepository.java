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

// ============= WAYPOINT REPOSITORY =============
public class WaypointRepository {
    private static final Logger log = LoggerFactory.getLogger(WaypointRepository.class);

    /**
     * Liste des waypoints avec filtres et bounds
     */
    public List<Waypoint> findWaypoints(String country, Double minLat, Double maxLat, 
                                         Double minLon, Double maxLon, int limit, int offset) {
        List<Waypoint> waypoints = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, country_code, country_name, ident, latitude, longitude " +
            "FROM waypoints WHERE 1=1"
        );

        if (country != null && !country.isBlank()) {
            sql.append(" AND country_code = ?");
        }
        if (minLat != null) sql.append(" AND latitude >= ?");
        if (maxLat != null) sql.append(" AND latitude <= ?");
        if (minLon != null) sql.append(" AND longitude >= ?");
        if (maxLon != null) sql.append(" AND longitude <= ?");

        sql.append(" ORDER BY ident LIMIT ? OFFSET ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
            if (minLat != null) stmt.setDouble(paramIndex++, minLat);
            if (maxLat != null) stmt.setDouble(paramIndex++, maxLat);
            if (minLon != null) stmt.setDouble(paramIndex++, minLon);
            if (maxLon != null) stmt.setDouble(paramIndex++, maxLon);
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                waypoints.add(mapWaypoint(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding waypoints", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Données optimisées pour la carte (léger)
     */
    public List<Map<String, Object>> findForMap(String country,Double minLat, Double maxLat, 
                                                  Double minLon, Double maxLon, int limit) {
        List<Map<String, Object>> waypoints = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, ident, latitude, longitude, country_code " +
            "FROM waypoints WHERE 1=1"
        );
        if (country != null && !country.isBlank()) {
            sql.append(" AND country_code = ?");
        }
        if (minLat != null) sql.append(" AND latitude >= ?");
        if (maxLat != null) sql.append(" AND latitude <= ?");
        if (minLon != null) sql.append(" AND longitude >= ?");
        if (maxLon != null) sql.append(" AND longitude <= ?");

        sql.append(" LIMIT ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (country != null && !country.isBlank()) {
                stmt.setString(paramIndex++, country);
            }
            if (minLat != null) stmt.setDouble(paramIndex++, minLat);
            if (maxLat != null) stmt.setDouble(paramIndex++, maxLat);
            if (minLon != null) stmt.setDouble(paramIndex++, minLon);
            if (maxLon != null) stmt.setDouble(paramIndex++, maxLon);
            stmt.setInt(paramIndex++, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> wp = new HashMap<>();
                wp.put("id", rs.getInt("id"));
                wp.put("ident", rs.getString("ident"));
                wp.put("lat", rs.getDouble("latitude"));
                wp.put("lon", rs.getDouble("longitude"));
                wp.put("country", rs.getString("country_code"));
                waypoints.add(wp);
            }

        } catch (SQLException e) {
            log.error("Error finding waypoints for map", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Récupère un waypoint par ID
     */
    public Waypoint findById(int id) {
        String sql = "SELECT id, country_code, country_name, ident, latitude, longitude " +
                     "FROM waypoints WHERE id = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, id);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return mapWaypoint(rs);
            }

        } catch (SQLException e) {
            log.error("Error finding waypoint by id", e);
            throw new RuntimeException(e);
        }

        return null;
    }

    /**
     * Recherche textuelle de waypoints
     */
    public List<Waypoint> searchWaypoints(String query, int limit) {
        List<Waypoint> waypoints = new ArrayList<>();
        String sql = 
            "SELECT id, country_code, country_name, ident, latitude, longitude " +
            "FROM waypoints " +
            "WHERE UPPER(ident) LIKE UPPER(?) " +
            "   OR LOWER(country_name) LIKE LOWER(?) " +
            "ORDER BY " +
            "  CASE " +
            "    WHEN UPPER(ident) = UPPER(?) THEN 1 " +
            "    WHEN UPPER(ident) LIKE UPPER(?) THEN 2 " +
            "    ELSE 3 " +
            "  END, ident " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            String likeQuery = "%" + query + "%";
            stmt.setString(1, likeQuery);
            stmt.setString(2, likeQuery);
            stmt.setString(3, query);
            stmt.setString(4, query + "%");
            stmt.setInt(5, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                waypoints.add(mapWaypoint(rs));
            }

        } catch (SQLException e) {
            log.error("Error searching waypoints", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Waypoints proches d'une position
     */
    public List<Waypoint> findNearLocation(double lat, double lon, int radiusKm, int limit) {
        String sql = 
            "SELECT id, country_code, country_name, ident, latitude, longitude, " +
            "ROUND(CAST( " +
            "  6371 * acos( " +
            "    cos(radians(?)) * cos(radians(latitude)) * " +
            "    cos(radians(longitude) - radians(?)) + " +
            "    sin(radians(?)) * sin(radians(latitude)) " +
            "  ) AS numeric), 2) AS distance_km " +
            "FROM waypoints " +
            "WHERE 6371 * acos( " +
            "    cos(radians(?)) * cos(radians(latitude)) * " +
            "    cos(radians(longitude) - radians(?)) + " +
            "    sin(radians(?)) * sin(radians(latitude)) " +
            "  ) <= ? " +
            "ORDER BY distance_km " +
            "LIMIT ?";

        List<Waypoint> waypoints = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setDouble(1, lat);
            stmt.setDouble(2, lon);
            stmt.setDouble(3, lat);
            stmt.setDouble(4, lat);
            stmt.setDouble(5, lon);
            stmt.setDouble(6, lat);
            stmt.setInt(7, radiusKm);
            stmt.setInt(8, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                waypoints.add(mapWaypoint(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding waypoints near location", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Waypoints d'un pays
     */
    public List<Waypoint> findByCountry(String countryCode, int limit) {
        String sql = 
            "SELECT id, country_code, country_name, ident, latitude, longitude " +
            "FROM waypoints " +
            "WHERE country_code = ? " +
            "ORDER BY ident " +
            "LIMIT ?";

        List<Waypoint> waypoints = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, countryCode);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                waypoints.add(mapWaypoint(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding waypoints by country", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Compte les waypoints avec filtres
     */
    public int countWaypoints(String country, Double minLat, Double maxLat, 
                               Double minLon, Double maxLon) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM waypoints WHERE 1=1");

        if (country != null && !country.isBlank()) sql.append(" AND country_code = ?");
        if (minLat != null) sql.append(" AND latitude >= ?");
        if (maxLat != null) sql.append(" AND latitude <= ?");
        if (minLon != null) sql.append(" AND longitude >= ?");
        if (maxLon != null) sql.append(" AND longitude <= ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
            if (minLat != null) stmt.setDouble(paramIndex++, minLat);
            if (maxLat != null) stmt.setDouble(paramIndex++, maxLat);
            if (minLon != null) stmt.setDouble(paramIndex++, minLon);
            if (maxLon != null) stmt.setDouble(paramIndex++, maxLon);

            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting waypoints", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * Statistiques waypoints par pays
     */
    public List<Map<String, Object>> getWaypointsByCountry() {
        String sql = 
            "SELECT country_code, country_name, COUNT(*) as waypoint_count " +
            "FROM waypoints " +
            "GROUP BY country_code, country_name " +
            "ORDER BY waypoint_count DESC " +
            "LIMIT 50";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            while (rs.next()) {
                Map<String, Object> item = new HashMap<>();
                item.put("countryCode", rs.getString("country_code"));
                item.put("countryName", rs.getString("country_name"));
                item.put("waypointCount", rs.getInt("waypoint_count"));
                results.add(item);
            }

        } catch (SQLException e) {
            log.error("Error fetching waypoints by country", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * OPTIMISÉ: Clustering côté serveur pour réduire le nombre de points
     * Regroupe les waypoints par grille géographique
     */
    public List<Map<String, Object>> findClustered(Double minLat, Double maxLat, 
                                                     Double minLon, Double maxLon, 
                                                     int zoom, int maxPoints) {
        List<Map<String, Object>> clusters = new ArrayList<>();
        
        // Calculer la taille de la grille selon le zoom
        double gridSize = getGridSize(zoom);
        
        String sql = 
            "SELECT " +
            "  FLOOR(latitude / ?) * ? AS grid_lat, " +
            "  FLOOR(longitude / ?) * ? AS grid_lon, " +
            "  COUNT(*) AS count, " +
            "  AVG(latitude) AS center_lat, " +
            "  AVG(longitude) AS center_lon, " +
            "  array_agg(id ORDER BY id LIMIT 10) AS waypoint_ids " +
            "FROM waypoints " +
            "WHERE latitude BETWEEN ? AND ? " +
            "  AND longitude BETWEEN ? AND ? " +
            "GROUP BY grid_lat, grid_lon " +
            "HAVING COUNT(*) >= 1 " +
            "ORDER BY count DESC " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setDouble(1, gridSize);
            stmt.setDouble(2, gridSize);
            stmt.setDouble(3, gridSize);
            stmt.setDouble(4, gridSize);
            stmt.setDouble(5, minLat != null ? minLat : -90);
            stmt.setDouble(6, maxLat != null ? maxLat : 90);
            stmt.setDouble(7, minLon != null ? minLon : -180);
            stmt.setDouble(8, maxLon != null ? maxLon : 180);
            stmt.setInt(9, maxPoints);

            long startTime = System.currentTimeMillis();
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> cluster = new HashMap<>();
                cluster.put("lat", rs.getDouble("center_lat"));
                cluster.put("lon", rs.getDouble("center_lon"));
                cluster.put("count", rs.getInt("count"));
                cluster.put("type", "waypoint");
                
                // Si cluster contient 1 seul point, retourner les détails
                if (rs.getInt("count") == 1) {
                    Array idsArray = rs.getArray("waypoint_ids");
                    if (idsArray != null) {
                        Integer[] ids = (Integer[]) idsArray.getArray();
                        if (ids.length > 0) {
                            cluster.put("id", ids[0]);
                            cluster.put("isCluster", false);
                        }
                    }
                } else {
                    cluster.put("isCluster", true);
                }
                
                clusters.add(cluster);
            }

            long duration = System.currentTimeMillis() - startTime;
            log.info("✅ Clustered {} waypoints in {}ms", clusters.size(), duration);

        } catch (SQLException e) {
            log.error("Error clustering waypoints", e);
            throw new RuntimeException(e);
        }

        return clusters;
    }

    /**
     * Obtenir les waypoints individuels dans une zone de cluster
     */
    public List<Map<String, Object>> findInClusterArea(double centerLat, double centerLon, 
                                                         double radius, int limit) {
        List<Map<String, Object>> waypoints = new ArrayList<>();
        
        String sql = 
            "SELECT id, ident, latitude, longitude, country_code " +
            "FROM waypoints " +
            "WHERE latitude BETWEEN ? AND ? " +
            "  AND longitude BETWEEN ? AND ? " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setDouble(1, centerLat - radius);
            stmt.setDouble(2, centerLat + radius);
            stmt.setDouble(3, centerLon - radius);
            stmt.setDouble(4, centerLon + radius);
            stmt.setInt(5, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                Map<String, Object> wp = new HashMap<>();
                wp.put("id", rs.getInt("id"));
                wp.put("ident", rs.getString("ident"));
                wp.put("lat", rs.getDouble("latitude"));
                wp.put("lon", rs.getDouble("longitude"));
                wp.put("country", rs.getString("country_code"));
                waypoints.add(wp);
            }

        } catch (SQLException e) {
            log.error("Error finding waypoints in cluster area", e);
            throw new RuntimeException(e);
        }

        return waypoints;
    }

    /**
     * Calculer la taille de grille appropriée selon le zoom
     */
    private double getGridSize(int zoom) {
        if (zoom <= 3) return 10.0;      // Grille de 10°
        if (zoom <= 5) return 5.0;       // Grille de 5°
        if (zoom <= 7) return 2.0;       // Grille de 2°
        if (zoom <= 9) return 1.0;       // Grille de 1°
        if (zoom <= 11) return 0.5;      // Grille de 0.5°
        if (zoom <= 13) return 0.1;      // Grille de 0.1°
        return 0.05;                     // Grille fine
    }

    private Waypoint mapWaypoint(ResultSet rs) throws SQLException {
        Waypoint waypoint = new Waypoint();
        waypoint.setId(rs.getInt("id"));
        waypoint.setCountryCode(rs.getString("country_code"));
        waypoint.setCountryName(rs.getString("country_name"));
        waypoint.setIdent(rs.getString("ident"));
        waypoint.setLatitude(rs.getBigDecimal("latitude"));
        waypoint.setLongitude(rs.getBigDecimal("longitude"));
        return waypoint;
    }
}