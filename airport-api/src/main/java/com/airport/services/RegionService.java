
package com.airport.services;

import com.airport.models.Region;
import com.airport.repositories.AirportRepository;
import com.airport.repositories.RegionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.*;
import java.sql.SQLException;



public class RegionService {
    private static final Logger log = LoggerFactory.getLogger(RegionService.class);
    private final RegionRepository repository = new RegionRepository();
    private final AirportRepository airportRepository = new AirportRepository();

    /**
     * Liste des régions avec filtres
     */
    public Map<String, Object> getRegions(String country, String continent, int limit) {
        log.info("Fetching regions - country:{}, continent:{}", country, continent);

        var regions = repository.findRegions(country, continent, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("data", regions);
        response.put("count", regions.size());

        return response;
    }

    /**
     * Détails d'une région
     */
    public Region getRegionByCode(String code) {
        log.info("Fetching region details for code: {}", code);
        return repository.findByCode(code);
    }
    public Map<String, Object> getRegionDetails(String code) {
        log.info("Fetching region details for: {}", code);
        
        var region = repository.findByCode(code);
        if (region == null) {
            throw new RuntimeException("Region not found: " + code);
        }

        try {
            // Statistiques des aéroports dans la région
            var airports = airportRepository.findByRegion(code, 100);
            var airportStats = airportRepository.getRegionAirportStats(code);
            
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("region", region);
            response.put("airports", airports);
            response.put("statistics", airportStats);
            
            return response;
        } catch (SQLException e) {
            log.error("Error fetching airports for region {}: {}", code, e.getMessage(), e);
            throw new RuntimeException("Database error fetching region airports for: " + code, e);
        }
    }
}