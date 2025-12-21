package com.airport.controllers;

import com.airport.repositories.FrequencyRepository;
import com.airport.services.FrequencyService;
import io.javalin.http.Context;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class FrequencyController {
    private static final Logger log = LoggerFactory.getLogger(FrequencyController.class);
    private static final FrequencyService service = new FrequencyService();
     private static final FrequencyRepository frequencyRepo = new FrequencyRepository();

    /**
     * Recherche avancée de fréquences
     */
    /**
     * GET /api/frequencies/airport/{ident}
     * Fréquences d'un aéroport spécifique
     */
    public static void getAirportFrequencies(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            var frequencies = service.getAirportFrequencies(ident);
            ctx.json(frequencies);

        } catch (RuntimeException e) {
            log.error("Error fetching airport frequencies", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(java.util.Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
            }
        } catch (Exception e) {
            log.error("Error fetching airport frequencies", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/frequencies/type/{type}?limit=100
     * Fréquences par type (TWR, GND, ATIS, etc.)
     */
    public static void getFrequenciesByType(Context ctx) {
        try {
            String type = ctx.pathParam("type");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

            var frequencies = service.getFrequenciesByType(type, limit);
            ctx.json(frequencies);

        } catch (Exception e) {
            log.error("Error fetching frequencies by type", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/frequencies/range?min=118.0&max=137.0&limit=100
     * Fréquences dans une gamme
     */
    public static void getFrequenciesByRange(Context ctx) {
        try {
            Double minMhz = ctx.queryParamAsClass("min", Double.class).getOrDefault(null);
            Double maxMhz = ctx.queryParamAsClass("max", Double.class).getOrDefault(null);

            if (minMhz == null || maxMhz == null) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameters 'min' and 'max' are required"
                ));
                return;
            }

            if (minMhz >= maxMhz) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameter 'min' must be less than 'max'"
                ));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

            var frequencies = service.getFrequenciesByRange(minMhz, maxMhz, limit);
            ctx.json(frequencies);

        } catch (Exception e) {
            log.error("Error fetching frequencies by range", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/frequencies/distribution
     * Distribution des types de fréquences
     */
    public static void getTypeDistribution(Context ctx) {
        try {
            var distribution = service.getTypeDistribution();
            ctx.json(distribution);

        } catch (Exception e) {
            log.error("Error fetching frequency type distribution", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }


    public static void searchFrequencies(Context ctx) {
        try {
            log.info("Searching airport frequencies with filters");
            
            String type = ctx.queryParam("type");
            Double minFrequency = ctx.queryParamAsClass("minFrequency", Double.class).getOrDefault(null);
            Double maxFrequency = ctx.queryParamAsClass("maxFrequency", Double.class).getOrDefault(null);
            String airport = ctx.queryParam("airport");
            String description = ctx.queryParam("description");
            
            int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var frequencies = frequencyRepo.searchFrequencies(
                type, minFrequency, maxFrequency, airport, description, limit, offset
            );
            
            int total = frequencyRepo.countFrequencies(type, minFrequency, maxFrequency, airport, description);

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("data", frequencies);
            response.put("count", frequencies.size());
            response.put("total", total);
            response.put("limit", limit);
            response.put("offset", offset);

            ctx.json(response);

        } catch (Exception e) {
            log.error("Error searching airport frequencies", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    
    public static void getFrequencyTypes(Context ctx) {
        try {
            log.info("Fetching airport frequency types");
            var types = frequencyRepo.getFrequencyTypes();
            ctx.json(types);
        } catch (Exception e) {
            log.error("Error fetching frequency types", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    
    public static void getFrequencyStats(Context ctx) {
        try {
            log.info("Fetching airport frequency statistics");
            var stats = frequencyRepo.getFrequencyStats();
            ctx.json(stats);
        } catch (Exception e) {
            log.error("Error fetching frequency statistics", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    
    public static void getFrequencyById(Context ctx) {
        try {
            String idParam = ctx.pathParam("id");
            log.info("Fetching airport frequency by ID: {}", idParam);
            
            int id = Integer.parseInt(idParam);
            // Vous pouvez ajouter une méthode findById dans le repository si nécessaire
            ctx.status(404).json(Map.of("error", "Not implemented yet"));
            
        } catch (NumberFormatException e) {
            log.warn("Invalid frequency ID format: {}", ctx.pathParam("id"));
            ctx.status(400).json(Map.of("error", "Invalid frequency ID format"));
        } catch (Exception e) {
            log.error("Error fetching frequency by ID", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
}