package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;


public class RegionRepository {
    private static final Logger log = LoggerFactory.getLogger(RegionRepository.class);

    /**
     * Liste des régions avec filtres
     */
    public List<Region> findRegions(String country, String continent, int limit) {
        List<Region> regions = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT id, code, local_code, name, continent, iso_country, " +
            "wikipedia_link, keywords FROM regions WHERE 1=1"
        );

        if (country != null && !country.isBlank()) {
            sql.append(" AND iso_country = ?");
        }
        if (continent != null && !continent.isBlank()) {
            sql.append(" AND continent = CAST( ? AS continent_enum)");
        }

        sql.append(" ORDER BY name LIMIT ?");

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {

            int paramIndex = 1;
            if (country != null && !country.isBlank()) stmt.setString(paramIndex++, country);
            if (continent != null && !continent.isBlank()) stmt.setString(paramIndex++, continent);
            stmt.setInt(paramIndex++, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                regions.add(mapRegion(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding regions", e);
            throw new RuntimeException(e);
        }

        return regions;
    }

    /**
     * Récupère une région par code
     */
    public Region findByCode(String code) {
        String sql = 
            "SELECT id, code, local_code, name, continent, iso_country, " +
            "wikipedia_link, keywords FROM regions WHERE code = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, code);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return mapRegion(rs);
            }

        } catch (SQLException e) {
            log.error("Error finding region by code", e);
            throw new RuntimeException(e);
        }

        return null;
    }
    public List<Region> findByCountry(String countryCode) {
        return findRegions(countryCode, null, 500);
    }
    private Region mapRegion(ResultSet rs) throws SQLException {
        Region region = new Region();
        region.setId(rs.getInt("id"));
        region.setCode(rs.getString("code"));
        region.setLocalCode(rs.getString("local_code"));
        region.setName(rs.getString("name"));
        region.setContinent(rs.getString("continent"));
        region.setIsoCountry(rs.getString("iso_country"));
        region.setWikipediaLink(rs.getString("wikipedia_link"));
        region.setKeywords(rs.getString("keywords"));
        return region;
    }
}