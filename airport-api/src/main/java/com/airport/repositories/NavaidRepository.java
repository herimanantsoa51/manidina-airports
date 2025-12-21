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

public class NavaidRepository  {
    private static final Logger log = LoggerFactory.getLogger(NavaidRepository.class);

    /**
     * Liste des navaids avec filtres et bounds
     */
    public List<Navaid> findNavaids(String type, String country, Double minLat, Double maxLat,
                                     Double minLon, Double maxLon, int limit, int offset) {
        List<Navaid> navaids = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power " +
            "FROM navaids WHERE 1=1"
        );

        if (type != null && !type.isBlank()) sql.append(" AND type = ?");
        if (country != null && !country.isBlank()) sql.append(" AND iso_country = ?");
        if (minLat != null) sql.append(" AND latitude_deg >= ?");
        if (maxLat != null) sql.append(" AND latitude_deg <= ?");
        if (minLon != null) sql.append(" AND longitude_deg >= ?");
        if (maxLon != null) sql.append(" AND longitude_deg <= ?");

        sql.append(" ORDER BY name LIMIT ? OFFSET ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (type != null && !type.isBlank()) stmt.setString(paramIndex++, type);
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
            if (minLat != null) stmt.setDouble(paramIndex++, minLat);
            if (maxLat != null) stmt.setDouble(paramIndex++, maxLat);
            if (minLon != null) stmt.setDouble(paramIndex++, minLon);
            if (maxLon != null) stmt.setDouble(paramIndex++, maxLon);
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                navaids.add(mapNavaid(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding navaids", e);
            throw new RuntimeException(e);
        }

        return navaids;
    }

    /**
     * Données optimisées pour la carte (léger)
     */
    public List<Map<String, Object>> findForMap(
            Double minLat, Double maxLat,
            Double minLon, Double maxLon,
            String country,
            List<String> types,
            int limit
    ) {
        List<Map<String, Object>> navaids = new ArrayList<>();
        
        StringBuilder sql = new StringBuilder(
            "SELECT id, ident, name, type, frequency_khz, " +
            "latitude_deg, longitude_deg, iso_country, power " +
            "FROM navaids WHERE 1=1"
        );

        // CORRECTION: Ajouter le filtre country
        if (country != null && !country.isBlank()) {
            sql.append(" AND iso_country = ?");
        }

        // CORRECTION: Ajouter le filtre types multiples
        if (types != null && !types.isEmpty()) {
            sql.append(" AND type IN (");
            sql.append("?, ".repeat(types.size()));
            sql.setLength(sql.length() - 2); // Enlever la dernière virgule
            sql.append(")");
        }

        // Filtre géographique
        if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
            sql.append(" AND latitude_deg BETWEEN ? AND ?");
            sql.append(" AND longitude_deg BETWEEN ? AND ?");
        }

        sql.append(" ORDER BY type, name LIMIT ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;

            // CORRECTION: Définir country
            if (country != null && !country.isBlank()) {
                stmt.setString(paramIndex++, country);
                log.info(" Filtering navaids by country: {}", country);
            }

            // CORRECTION: Définir types
            if (types != null && !types.isEmpty()) {
                for (String type : types) {
                    stmt.setString(paramIndex++, type);
                }
                log.info(" Filtering navaids by types: {}", types);
            }

            // Bounds
            if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
                stmt.setDouble(paramIndex++, minLat);
                stmt.setDouble(paramIndex++, maxLat);
                stmt.setDouble(paramIndex++, minLon);
                stmt.setDouble(paramIndex++, maxLon);
            }

            stmt.setInt(paramIndex++, limit);

            long startTime = System.currentTimeMillis();
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> navaid = new HashMap<>();
                navaid.put("id", rs.getInt("id"));
                navaid.put("ident", rs.getString("ident"));
                navaid.put("name", rs.getString("name"));
                navaid.put("type", rs.getString("type"));
                navaid.put("frequencyKhz", rs.getObject("frequency_khz"));
                navaid.put("lat", rs.getDouble("latitude_deg"));
                navaid.put("lon", rs.getDouble("longitude_deg"));
                navaid.put("country", rs.getString("iso_country"));
                navaid.put("power", rs.getString("power"));
                navaids.add(navaid);
            }

            long duration = System.currentTimeMillis() - startTime;
            log.info(" Loaded {} navaids in {}ms", navaids.size(), duration);

        } catch (SQLException e) {
            log.error(" Error loading navaids for map", e);
            throw new RuntimeException(e);
        }

        return navaids;
    }

    /**
     * Recherche textuelle de navaids
     */
    public List<Navaid> searchNavaids(String query, int limit) {
        List<Navaid> navaids = new ArrayList<>();
        String sql = 
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power " +
            "FROM navaids " +
            "WHERE LOWER(name) LIKE LOWER(?) " +
            "   OR UPPER(ident) = UPPER(?) " +
            "   OR UPPER(associated_airport) = UPPER(?) " +
            "ORDER BY " +
            "  CASE " +
            "    WHEN UPPER(ident) = UPPER(?) THEN 1 " +
            "    WHEN LOWER(name) LIKE LOWER(?) THEN 2 " +
            "    ELSE 3 " +
            "  END, name " +
            "LIMIT ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            String likeQuery = "%" + query + "%";
            stmt.setString(1, likeQuery);
            stmt.setString(2, query);
            stmt.setString(3, query);
            stmt.setString(4, query);
            stmt.setString(5, likeQuery);
            stmt.setInt(6, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                navaids.add(mapNavaid(rs));
            }

        } catch (SQLException e) {
            log.error("Error searching navaids", e);
            throw new RuntimeException(e);
        }

        return navaids;
    }

    /**
     * Récupère un navaid par ID
     */
    public Navaid findById(Integer id) {
        String sql = 
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power " +
            "FROM navaids WHERE id = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, id);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return mapNavaid(rs);
            }

        } catch (SQLException e) {
            log.error("Error finding navaid by id", e);
            throw new RuntimeException(e);
        }

        return null;
    }

    /**
     * Trouve navaids proches d'une position
     */
    public List<Navaid> findNearLocation(double lat, double lon, int radiusKm) {
        String sql = 
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power, " +
            "ROUND(CAST( " +
            "  6371 * acos( " +
            "    cos(radians(?)) * cos(radians(latitude_deg)) * " +
            "    cos(radians(longitude_deg) - radians(?)) + " +
            "    sin(radians(?)) * sin(radians(latitude_deg)) " +
            "  ) AS numeric), 2) AS distance_km " +
            "FROM navaids " +
            "WHERE 6371 * acos( " +
            "    cos(radians(?)) * cos(radians(latitude_deg)) * " +
            "    cos(radians(longitude_deg) - radians(?)) + " +
            "    sin(radians(?)) * sin(radians(latitude_deg)) " +
            "  ) <= ? " +
            "ORDER BY distance_km " +
            "LIMIT 100";

        List<Navaid> navaids = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setDouble(1, lat);
            stmt.setDouble(2, lon);
            stmt.setDouble(3, lat);
            stmt.setDouble(4, lat);
            stmt.setDouble(5, lon);
            stmt.setDouble(6, lat);
            stmt.setInt(7, radiusKm);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                navaids.add(mapNavaid(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding navaids near location", e);
            throw new RuntimeException(e);
        }

        return navaids;
    }

    /**
     * Navaids associés à un aéroport
     */
    public List<Navaid> findByAirport(String airportIdent) {
        String sql = 
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power " +
            "FROM navaids " +
            "WHERE associated_airport = ? " +
            "ORDER BY type, name";

        List<Navaid> navaids = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, airportIdent);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                navaids.add(mapNavaid(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding navaids for airport", e);
            throw new RuntimeException(e);
        }

        return navaids;
    }

    /**
     * Compte total de navaids avec filtres
     */
    public int countNavaids(String type, String country, Double minLat, Double maxLat,
                            Double minLon, Double maxLon) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM navaids WHERE 1=1");

        if (type != null && !type.isBlank()) sql.append(" AND type = ?");
        if (country != null && !country.isBlank()) sql.append(" AND iso_country = ?");
        if (minLat != null) sql.append(" AND latitude_deg >= ?");
        if (maxLat != null) sql.append(" AND latitude_deg <= ?");
        if (minLon != null) sql.append(" AND longitude_deg >= ?");
        if (maxLon != null) sql.append(" AND longitude_deg <= ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (type != null && !type.isBlank()) stmt.setString(paramIndex++, type);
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
            log.error("Error counting navaids", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * OPTIMISÉ: Clustering côté serveur pour les navaids
     * Regroupe par grille géographique selon le zoom
     */
    public List<Map<String, Object>> findClustered(String type, Double minLat, Double maxLat,
                                                     Double minLon, Double maxLon, 
                                                     int zoom, int maxPoints) {
        List<Map<String, Object>> clusters = new ArrayList<>();
        
        // Calculer la taille de la grille selon le zoom
        double gridSize = getGridSize(zoom);
        
        StringBuilder sql = new StringBuilder(
            "SELECT " +
            "  FLOOR(latitude_deg / ?) * ? AS grid_lat, " +
            "  FLOOR(longitude_deg / ?) * ? AS grid_lon, " +
            "  COUNT(*) AS count, " +
            "  AVG(latitude_deg) AS center_lat, " +
            "  AVG(longitude_deg) AS center_lon, " +
            "  array_agg(id ORDER BY id LIMIT 10) AS navaid_ids, " +
            "  array_agg(DISTINCT type) AS types " +
            "FROM navaids " +
            "WHERE latitude_deg BETWEEN ? AND ? " +
            "  AND longitude_deg BETWEEN ? AND ? "
        );
        
        if (type != null && !type.isBlank()) {
            sql.append(" AND type = ? ");
        }
        
        sql.append(
            "GROUP BY grid_lat, grid_lon " +
            "HAVING COUNT(*) >= 1 " +
            "ORDER BY count DESC " +
            "LIMIT ?"
        );

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            stmt.setDouble(paramIndex++, gridSize);
            stmt.setDouble(paramIndex++, gridSize);
            stmt.setDouble(paramIndex++, gridSize);
            stmt.setDouble(paramIndex++, gridSize);
            stmt.setDouble(paramIndex++, minLat != null ? minLat : -90);
            stmt.setDouble(paramIndex++, maxLat != null ? maxLat : 90);
            stmt.setDouble(paramIndex++, minLon != null ? minLon : -180);
            stmt.setDouble(paramIndex++, maxLon != null ? maxLon : 180);
            
            if (type != null && !type.isBlank()) {
                stmt.setString(paramIndex++, type);
            }
            
            stmt.setInt(paramIndex++, maxPoints);

            long startTime = System.currentTimeMillis();
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> cluster = new HashMap<>();
                cluster.put("lat", rs.getDouble("center_lat"));
                cluster.put("lon", rs.getDouble("center_lon"));
                cluster.put("count", rs.getInt("count"));
                cluster.put("type", "navaid");
                
                // Si cluster contient 1 seul point, retourner les détails
                int count = rs.getInt("count");
                if (count == 1) {
                    Array idsArray = rs.getArray("navaid_ids");
                    if (idsArray != null) {
                        Integer[] ids = (Integer[]) idsArray.getArray();
                        if (ids.length > 0) {
                            cluster.put("id", ids[0]);
                            cluster.put("isCluster", false);
                            
                            // Ajouter le type du navaid
                            Array typesArray = rs.getArray("types");
                            if (typesArray != null) {
                                String[] types = (String[]) typesArray.getArray();
                                if (types.length > 0) {
                                    cluster.put("navaidType", types[0]);
                                }
                            }
                        }
                    }
                } else {
                    cluster.put("isCluster", true);
                }
                
                clusters.add(cluster);
            }

            long duration = System.currentTimeMillis() - startTime;
            log.info("✅ Clustered {} navaids in {}ms", clusters.size(), duration);

        } catch (SQLException e) {
            log.error("Error clustering navaids", e);
            throw new RuntimeException(e);
        }

        return clusters;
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

    public List<Navaid> searchNavaids(
    String type, String country, String usageType, String power,
    Integer minFrequency, Integer maxFrequency, String associatedAirport,
    int limit, int offset
) throws SQLException {
    
    StringBuilder sql = new StringBuilder(
        "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
        "elevation_ft, iso_country, associated_airport, usage_type, power " +
        "FROM navaids WHERE 1=1 "
    );
    
    if (type != null && !type.isBlank()) 
        sql.append("AND type = ? ");
    if (country != null && !country.isBlank()) 
        sql.append("AND iso_country = ? ");
    if (usageType != null && !usageType.isBlank()) 
        sql.append("AND usage_type = ? ");
    if (power != null && !power.isBlank()) 
        sql.append("AND power = ? ");
    if (minFrequency != null) 
        sql.append("AND frequency_khz >= ? ");
    if (maxFrequency != null) 
        sql.append("AND frequency_khz <= ? ");
    if (associatedAirport != null && !associatedAirport.isBlank()) 
        sql.append("AND associated_airport = ? ");
    
    sql.append("ORDER BY name LIMIT ? OFFSET ?");
    
    List<Navaid> navaids = new ArrayList<>();
    
    try (Connection conn = DatabaseConfig.getConnection();
         PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
        
        int paramIndex = 1;
        if (type != null && !type.isBlank()) 
            stmt.setString(paramIndex++, type);
        if (country != null && !country.isBlank()) 
            stmt.setString(paramIndex++, country);
        if (usageType != null && !usageType.isBlank()) 
            stmt.setString(paramIndex++, usageType);
        if (power != null && !power.isBlank()) 
            stmt.setString(paramIndex++, power);
        if (minFrequency != null) 
            stmt.setInt(paramIndex++, minFrequency);
        if (maxFrequency != null) 
            stmt.setInt(paramIndex++, maxFrequency);
        if (associatedAirport != null && !associatedAirport.isBlank()) 
            stmt.setString(paramIndex++, associatedAirport);
        stmt.setInt(paramIndex++, limit);
        stmt.setInt(paramIndex++, offset);
        
        ResultSet rs = stmt.executeQuery();
        while (rs.next()) {
            navaids.add(mapNavaid(rs));
        }
    }
    
    return navaids;
}

    /**
     * Compte les navaids avec filtres
     */
    public int countNavaidsAdvanced(
        String type, String country, String usageType, String power,
        Integer minFrequency, Integer maxFrequency, String associatedAirport
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM navaids WHERE 1=1 ");
        
        if (type != null && !type.isBlank()) 
            sql.append("AND type = ? ");
        if (country != null && !country.isBlank()) 
            sql.append("AND iso_country = ? ");
        if (usageType != null && !usageType.isBlank()) 
            sql.append("AND usage_type = ? ");
        if (power != null && !power.isBlank()) 
            sql.append("AND power = ? ");
        if (minFrequency != null) 
            sql.append("AND frequency_khz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND frequency_khz <= ? ");
        if (associatedAirport != null && !associatedAirport.isBlank()) 
            sql.append("AND associated_airport = ? ");
        
        try (Connection conn = DatabaseConfig.getConnection();
            PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (country != null && !country.isBlank()) 
                stmt.setString(paramIndex++, country);
            if (usageType != null && !usageType.isBlank()) 
                stmt.setString(paramIndex++, usageType);
            if (power != null && !power.isBlank()) 
                stmt.setString(paramIndex++, power);
            if (minFrequency != null) 
                stmt.setInt(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setInt(paramIndex++, maxFrequency);
            if (associatedAirport != null && !associatedAirport.isBlank()) 
                stmt.setString(paramIndex++, associatedAirport);
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }
        }
        
        return 0;
    }


    public List<Map<String, Object>> getNavaidTypes() throws SQLException {
        String sql = "SELECT type, COUNT(*) as count, " +
                     "MIN(frequency_khz) as min_freq, MAX(frequency_khz) as max_freq " +
                     "FROM navaids " +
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
                type.put("description", getNavaidTypeDescription(rs.getString("type")));
                types.add(type);
            }
        }
        
        return types;
    }
    
    private String getNavaidTypeDescription(String type) {
        switch (type) {
            case "VOR": return "VHF Omnidirectional Range - Radio navigation aid";
            case "NDB": return "Non-Directional Beacon - Radio beacon";
            case "DME": return "Distance Measuring Equipment";
            case "TACAN": return "Tactical Air Navigation";
            case "VOR-DME": return "VOR with DME";
            case "VORTAC": return "VOR and TACAN combined";
            case "NDB-DME": return "NDB with DME";
            default: return "Navigation aid";
        }
    }
    
    public List<Map<String, Object>> getNavaidStats() throws SQLException {
        String sql = "SELECT type, COUNT(*) as count, " +
                     "AVG(frequency_khz) as avg_freq, " +
                     "MIN(frequency_khz) as min_freq, " +
                     "MAX(frequency_khz) as max_freq " +
                     "FROM navaids " +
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
                stat.put("avgFrequency", rs.getDouble("avg_freq"));
                stat.put("minFrequency", rs.getDouble("min_freq"));
                stat.put("maxFrequency", rs.getDouble("max_freq"));
                stats.add(stat);
            }
        }
        
        return stats;
    }
    
    public List<Navaid> searchNavaidsAdvanced(
        String type, String country, String usageType, String power,
        Integer minFrequency, Integer maxFrequency, String associatedAirport,
        String searchText, int limit, int offset
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder(
            "SELECT id, ident, name, type, frequency_khz, latitude_deg, longitude_deg, " +
            "elevation_ft, iso_country, associated_airport, usage_type, power " +
            "FROM navaids WHERE 1=1 "
        );
        
        // Filtres de base
        if (type != null && !type.isBlank()) 
            sql.append("AND type = ? ");
        if (country != null && !country.isBlank()) 
            sql.append("AND iso_country = ? ");
        if (usageType != null && !usageType.isBlank()) 
            sql.append("AND usage_type = ? ");
        if (power != null && !power.isBlank()) 
            sql.append("AND power = ? ");
        if (minFrequency != null) 
            sql.append("AND frequency_khz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND frequency_khz <= ? ");
        if (associatedAirport != null && !associatedAirport.isBlank()) 
            sql.append("AND associated_airport = ? ");
        
        // Recherche textuelle
        if (searchText != null && !searchText.isBlank()) {
            sql.append("AND (LOWER(name) LIKE LOWER(?) ");
            sql.append("OR UPPER(ident) = UPPER(?) ");
            sql.append("OR UPPER(associated_airport) = UPPER(?)) ");
        }
        
        sql.append("ORDER BY name LIMIT ? OFFSET ?");
        
        List<Navaid> navaids = new ArrayList<>();
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (country != null && !country.isBlank()) 
                stmt.setString(paramIndex++, country);
            if (usageType != null && !usageType.isBlank()) 
                stmt.setString(paramIndex++, usageType);
            if (power != null && !power.isBlank()) 
                stmt.setString(paramIndex++, power);
            if (minFrequency != null) 
                stmt.setInt(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setInt(paramIndex++, maxFrequency);
            if (associatedAirport != null && !associatedAirport.isBlank()) 
                stmt.setString(paramIndex++, associatedAirport);
            
            if (searchText != null && !searchText.isBlank()) {
                String likeQuery = "%" + searchText + "%";
                stmt.setString(paramIndex++, likeQuery);
                stmt.setString(paramIndex++, searchText);
                stmt.setString(paramIndex++, searchText);
            }
            
            stmt.setInt(paramIndex++, limit);
            stmt.setInt(paramIndex++, offset);
            
            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                navaids.add(mapNavaid(rs));
            }
        }
        
        return navaids;
    }
    
    public int countNavaidsAdvanced(
        String type, String country, String usageType, String power,
        Integer minFrequency, Integer maxFrequency, String associatedAirport,
        String searchText
    ) throws SQLException {
        
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM navaids WHERE 1=1 ");
        
        if (type != null && !type.isBlank()) 
            sql.append("AND type = ? ");
        if (country != null && !country.isBlank()) 
            sql.append("AND iso_country = ? ");
        if (usageType != null && !usageType.isBlank()) 
            sql.append("AND usage_type = ? ");
        if (power != null && !power.isBlank()) 
            sql.append("AND power = ? ");
        if (minFrequency != null) 
            sql.append("AND frequency_khz >= ? ");
        if (maxFrequency != null) 
            sql.append("AND frequency_khz <= ? ");
        if (associatedAirport != null && !associatedAirport.isBlank()) 
            sql.append("AND associated_airport = ? ");
        
        if (searchText != null && !searchText.isBlank()) {
            sql.append("AND (LOWER(name) LIKE LOWER(?) ");
            sql.append("OR UPPER(ident) = UPPER(?) ");
            sql.append("OR UPPER(associated_airport) = UPPER(?)) ");
        }
        
        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            
            int paramIndex = 1;
            
            if (type != null && !type.isBlank()) 
                stmt.setString(paramIndex++, type);
            if (country != null && !country.isBlank()) 
                stmt.setString(paramIndex++, country);
            if (usageType != null && !usageType.isBlank()) 
                stmt.setString(paramIndex++, usageType);
            if (power != null && !power.isBlank()) 
                stmt.setString(paramIndex++, power);
            if (minFrequency != null) 
                stmt.setInt(paramIndex++, minFrequency);
            if (maxFrequency != null) 
                stmt.setInt(paramIndex++, maxFrequency);
            if (associatedAirport != null && !associatedAirport.isBlank()) 
                stmt.setString(paramIndex++, associatedAirport);
            
            if (searchText != null && !searchText.isBlank()) {
                String likeQuery = "%" + searchText + "%";
                stmt.setString(paramIndex++, likeQuery);
                stmt.setString(paramIndex++, searchText);
                stmt.setString(paramIndex++, searchText);
            }
            
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }
        }
        
        return 0;
    }
    private Navaid mapNavaid(ResultSet rs) throws SQLException {
        Navaid navaid = new Navaid();
        navaid.setId(rs.getInt("id"));
        navaid.setIdent(rs.getString("ident"));
        navaid.setName(rs.getString("name"));
        navaid.setType(rs.getString("type"));
        navaid.setFrequencyKhz((Integer) rs.getObject("frequency_khz"));
        navaid.setLatitudeDeg(rs.getBigDecimal("latitude_deg"));
        navaid.setLongitudeDeg(rs.getBigDecimal("longitude_deg"));
        navaid.setElevationFt((Integer) rs.getObject("elevation_ft"));
        navaid.setIsoCountry(rs.getString("iso_country"));
        navaid.setAssociatedAirport(rs.getString("associated_airport"));
        navaid.setUsageType(rs.getString("usage_type"));
        navaid.setPower(rs.getString("power"));
        return navaid;
    }
}