package com.airport.controllers;

import com.airport.repositories.NavaidRepository;
import com.airport.services.NavaidService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class NavaidController {
    private static final Logger log = LoggerFactory.getLogger(NavaidController.class);
    private static final NavaidService service = new NavaidService();
    private static final com.airport.repositories.NavaidRepository navaidRepo = new com.airport.repositories.NavaidRepository();

    /**
     * GET /api/navaids?type=VOR&country=FR&minLat=...&maxLat=...&minLon=...&maxLon=...&limit=100
     */
    // public static void getNavaids(Context ctx) {
    //     try {
    //         String type = ctx.queryParam("type");
    //         String country = ctx.queryParam("country");
    //         Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
    //         Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
    //         Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
    //         Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
    //         Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(200);
    //         Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);
            

    //         var navaids = service.getNavaids(type, country, minLat, maxLat, minLon, maxLon, limit, offset);
    //         ctx.json(navaids);
    //     } catch (Exception e) {
    //         log.error("Error fetching navaids", e);
    //         ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
    //     }
    // }
    
    public static void searchNavaids(Context ctx) {
        try {
            log.info("Searching navaids with filters");
            
            String type = ctx.queryParam("type");
            String country = ctx.queryParam("country");
            String usageType = ctx.queryParam("usageType");
            String power = ctx.queryParam("power");
            Integer minFrequency = ctx.queryParamAsClass("minFrequency", Integer.class).getOrDefault(null);
            Integer maxFrequency = ctx.queryParamAsClass("maxFrequency", Integer.class).getOrDefault(null);
            String airport = ctx.queryParam("airport");
            String search = ctx.queryParam("search");
            
            int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var navaids = navaidRepo.searchNavaidsAdvanced(
                type, country, usageType, power, minFrequency, maxFrequency,
                airport, search, limit, offset
            );
            
            int total = navaidRepo.countNavaidsAdvanced(
                type, country, usageType, power, minFrequency, maxFrequency,
                airport, search
            );

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("data", navaids);
            response.put("count", navaids.size());
            response.put("total", total);
            response.put("limit", limit);
            response.put("offset", offset);

            ctx.json(response);

        } catch (Exception e) {
            log.error("Error searching navaids", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    
    public static void getNavaidTypes(Context ctx) {
        try {
            log.info("Fetching navaid types");
            var types = navaidRepo.getNavaidTypes();
            ctx.json(types);
        } catch (Exception e) {
            log.error("Error fetching navaid types", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    
    public static void getNavaidStats(Context ctx) {
        try {
            log.info("Fetching navaid statistics");
            var stats = navaidRepo.getNavaidStats();
            ctx.json(stats);
        } catch (Exception e) {
            log.error("Error fetching navaid statistics", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
    public static void getNavaids(Context ctx) {
        try {
            String type = ctx.queryParam("type");
            String country = ctx.queryParam("country");
            String usageType = ctx.queryParam("usageType");
            String power = ctx.queryParam("power");
            Integer minFrequency = ctx.queryParamAsClass("minFrequency", Integer.class).getOrDefault(null);
            Integer maxFrequency = ctx.queryParamAsClass("maxFrequency", Integer.class).getOrDefault(null);
            String airport = ctx.queryParam("airport");
            int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var navaids = navaidRepo.searchNavaids(
                type, country, usageType, power,
                minFrequency, maxFrequency, airport,
                limit, offset
            );
            
            int total = navaidRepo.countNavaidsAdvanced(
                type, country, usageType, power,
                minFrequency, maxFrequency, airport
            );

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("data", navaids);
            response.put("count", navaids.size());
            response.put("total", total);
            response.put("limit", limit);
            response.put("offset", offset);

            ctx.json(response);

        } catch (Exception e) {
            log.error("Error searching navaids", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }


    
    /**
     * GET /api/navaids/map-data?type=VOR&minLat=...&maxLat=...&minLon=...&maxLon=...&limit=500
     */
    public static void getMapData(Context ctx) {
        try {
            // Bounds géographiques
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            
            // CORRECTION: Récupérer country
            String country = ctx.queryParam("country");
            
            // CORRECTION: Récupérer types multiples
            List<String> types = ctx.queryParams("type");
            
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(300);

            log.info("Loading navaids - country: {}, types: {}, limit: {}", 
                     country, types, limit);

            long startTime = System.currentTimeMillis();
            var navaids = service.getMapData(minLat, maxLat, minLon, maxLon, 
                                            country, types, limit);
            long duration = System.currentTimeMillis() - startTime;
            
            ctx.json(java.util.Map.of(
                "navaids", navaids,
                "count", navaids.size(),
                "limit", limit,
                "duration_ms", duration
            ));

        } catch (Exception e) {
            log.error("Error fetching navaid map data", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /**
     * GET /api/navaids/search?q=paris
     */
    // public static void searchNavaids(Context ctx) {
    //     try {
    //         String query = ctx.queryParam("q");
    //         if (query == null || query.trim().isEmpty()) {
    //             ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' required"));
    //             return;
    //         }

    //         Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
    //         var results = service.searchNavaids(query, limit);
    //         ctx.json(results);
    //     } catch (Exception e) {
    //         log.error("Error searching navaids", e);
    //         ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
    //     }
    // }

    /**
     * GET /api/navaids/{id}
     */
    public static void getNavaidById(Context ctx) {
        try {
            Integer id = ctx.pathParamAsClass("id", Integer.class).get();
            var navaid = service.getNavaidById(id);
            
            if (navaid == null) {
                ctx.status(404).json(java.util.Map.of("error", "Navaid not found"));
                return;
            }
            
            ctx.json(navaid);
        } catch (Exception e) {
            HashMap response = new HashMap<>();
            response.put("error", e.getMessage());
            log.error("Error fetching navaid", e);
            ctx.status(500).json(response);
        }
    }

    /**
     * NOUVEAU: GET /api/navaids/clustered?type=VOR&minLat=...&maxLat=...&minLon=...&maxLon=...&zoom=8
     * Retourne les navaids avec clustering côté serveur pour optimiser les performances
     */
    public static void getClustered(Context ctx) {
        try {
            String type = ctx.queryParam("type");
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer zoom = ctx.queryParamAsClass("zoom", Integer.class).getOrDefault(8);
            Integer maxPoints = ctx.queryParamAsClass("maxPoints", Integer.class).getOrDefault(1000);

            var clusters = service.getClusteredNavaids(type, minLat, maxLat, minLon, maxLon, zoom, maxPoints);
            
            ctx.json(java.util.Map.of(
                "type", "FeatureCollection",
                "features", clusters,
                "metadata", java.util.Map.of(
                    "count", clusters.size(),
                    "zoom", zoom,
                    "clustered", true
                )
            ));

        } catch (Exception e) {
            log.error("Error fetching clustered navaids", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}