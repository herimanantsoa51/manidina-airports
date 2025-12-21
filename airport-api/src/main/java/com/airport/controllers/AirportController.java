package com.airport.controllers;

import com.airport.services.AirportService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.List;
import java.util.Map;

public class AirportController {
    private static final Logger log = LoggerFactory.getLogger(AirportController.class);
    private static final AirportService service = new AirportService();

    /**
     * GET /api/airports
     * Filtres: type, continent, country, region, scheduled, sort, limit, offset
     */
    public static void getAirports(Context ctx) {
        try {
            String type = ctx.queryParam("type");
            String continent = ctx.queryParam("continent");
            String country = ctx.queryParam("country");
            String region = ctx.queryParam("region");
            Boolean scheduled = ctx.queryParamAsClass("scheduled", Boolean.class)
                      .getOrDefault(null);
            Integer minElevation = ctx.queryParamAsClass("minElevation", Integer.class).getOrDefault(null);
            Integer maxElevation = ctx.queryParamAsClass("maxElevation", Integer.class).getOrDefault(null);
            Integer minRunways = ctx.queryParamAsClass("minRunways", Integer.class).getOrDefault(null);
            Integer maxRunways = ctx.queryParamAsClass("maxRunways", Integer.class).getOrDefault(null);
            Integer minRunwayLength = ctx.queryParamAsClass("minRunwayLength", Integer.class).getOrDefault(null);
            Integer maxRunwayLength = ctx.queryParamAsClass("maxRunwayLength", Integer.class).getOrDefault(null);
            Integer minDestinations = ctx.queryParamAsClass("minDestinations", Integer.class).getOrDefault(null);
            Integer maxDestinations = ctx.queryParamAsClass("maxDestinations", Integer.class).getOrDefault(null);
            
            String sortBy = ctx.queryParamAsClass("sort", String.class).getOrDefault("name");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);
    
            var airports = service.getAirports(type, continent, country, region, scheduled, 
                                              minElevation, maxElevation, minRunways, maxRunways,
                                              minRunwayLength, maxRunwayLength, 
                                              minDestinations, maxDestinations,
                                              sortBy, limit, offset);
            ctx.json(airports);
        } catch (Exception e) {
            log.error("Error fetching airports", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    // Dans AirportController.java - AJOUTER cette méthode

        /**
         * GET /api/airports/map-data
         * Endpoint optimisé pour la carte - retourne uniquement les données essentielles
         * Supporte filtrage par zone géographique (bounds)
         */
    public static void getMapData(Context ctx) {
        try {
            // Filtres de base
            List<String> types = ctx.queryParams("type");
            String country = ctx.queryParam("country");
            Boolean scheduled = ctx.queryParamAsClass("scheduled", Boolean.class).getOrDefault(null);
            
            // Bounds géographiques
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10000);
            String continent = ctx.queryParamAsClass("continent", String.class).getOrDefault(null);
            List<String> regions = ctx.queryParams("region");

            long startTime = System.currentTimeMillis();
            var mapData = service.getMapData(types, country, scheduled,
                                            minLat, maxLat, minLon, maxLon,continent,regions, limit);
            long duration = System.currentTimeMillis() - startTime;
            
            // Ajouter des métadonnées de performance
            @SuppressWarnings("unchecked")
            var response = (java.util.Map<String, Object>) mapData;
            response.put("duration_ms", duration);
            response.put("limit", limit);
            
            ctx.json(response);

        } catch (Exception e) {
            log.error("Error fetching map data", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

/**
 * NOUVEAU: GET /api/airports/tiles/{z}/{x}/{y}
 * Chargement par tuiles (tile-based) - Approche Google Maps
 */
    public static void getAirportsByTile(Context ctx) {
        try {
            int zoom = ctx.pathParamAsClass("z", Integer.class).get();
            int tileX = ctx.pathParamAsClass("x", Integer.class).get();
            int tileY = ctx.pathParamAsClass("y", Integer.class).get();
            
            // Filtres optionnels
            List<String> types = ctx.queryParams("type");
            String country = ctx.queryParam("country");
            Boolean scheduled = ctx.queryParamAsClass("scheduled", Boolean.class).getOrDefault(null);
            
            log.info(" Loading tile {}/{}/{}", zoom, tileX, tileY);
            
            var airports = service.getAirportsByTile(zoom, tileX, tileY, types, country, scheduled);
            
            ctx.json(java.util.Map.of(
                "tile", java.util.Map.of("z", zoom, "x", tileX, "y", tileY),
                "airports", airports,
                "count", airports.size()
            ));
            
        } catch (Exception e) {
            log.error("Error fetching tile data", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /**
     * GET /api/airports/search?q=paris
     */
    public static void searchAirports(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' is required"));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchAirports(query, limit);
            ctx.json(results);
        } catch (Exception e) {
            log.error("Error searching airports", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /**
     * GET /api/airports/{ident}
     */
    public static void getAirportByIdent(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            var airport = service.getAirportByIdent(ident);
            
            if (airport == null) {
                ctx.status(404).json(java.util.Map.of("error", "Airport not found"));
                return;
            }
            
            ctx.json(airport);
        } catch (Exception e) {
            log.error("Error fetching airport", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airports/{ident}/routes
     */
    public static void getAirportRoutes(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            String direction = ctx.queryParam("direction"); // incoming, outgoing, both
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            
            var routes = service.getAirportRoutes(ident, direction, limit);
            ctx.json(routes);
        } catch (Exception e) {
            log.error("Error fetching airport routes", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airports/{ident}/runways
     */
    public static void getAirportRunways(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            var runways = service.getAirportRunways(ident);
            ctx.json(runways);
        } catch (Exception e) {
            log.error("Error fetching airport runways", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airports/{ident}/frequencies
     */
    public static void getAirportFrequencies(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            var frequencies = service.getAirportFrequencies(ident);
            ctx.json(frequencies);
        } catch (Exception e) {
            log.error("Error fetching airport frequencies", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airports/{ident}/nearby?radius=100
     */
    public static void getNearbyAirports(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            Integer radiusKm = ctx.queryParamAsClass("radius", Integer.class).getOrDefault(50);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(20);
            
            var nearby = service.getNearbyAirports(ident, radiusKm, limit);
            ctx.json(nearby);
        } catch (Exception e) {
            log.error("Error fetching nearby airports", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airports/{ident}/navaids?radius=50
     */
    public static void getNearbyNavaids(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            Integer radiusKm = ctx.queryParamAsClass("radius", Integer.class).getOrDefault(50);
            
            var navaids = service.getNearbyNavaids(ident, radiusKm);
            ctx.json(navaids);
        } catch (Exception e) {
            log.error("Error fetching nearby navaids", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}