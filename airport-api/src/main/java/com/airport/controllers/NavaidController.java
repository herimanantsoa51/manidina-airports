package com.airport.controllers;

import com.airport.services.NavaidService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NavaidController {
    private static final Logger log = LoggerFactory.getLogger(NavaidController.class);
    private static final NavaidService service = new NavaidService();

    /**
     * GET /api/navaids?type=VOR&country=FR&minLat=...&maxLat=...&minLon=...&maxLon=...&limit=100
     */
    public static void getNavaids(Context ctx) {
        try {
            String type = ctx.queryParam("type");
            String country = ctx.queryParam("country");
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(200);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var navaids = service.getNavaids(type, country, minLat, maxLat, minLon, maxLon, limit, offset);
            ctx.json(navaids);
        } catch (Exception e) {
            log.error("Error fetching navaids", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/navaids/map-data?type=VOR&minLat=...&maxLat=...&minLon=...&maxLon=...&limit=500
     */
    public static void getMapData(Context ctx) {
        try {
            String type = ctx.queryParam("type");
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(500);

            var data = service.getMapData(type, minLat, maxLat, minLon, maxLon, limit);
            ctx.json(data);
        } catch (Exception e) {
            log.error("Error fetching navaids for map", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/navaids/search?q=paris
     */
    public static void searchNavaids(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' required"));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchNavaids(query, limit);
            ctx.json(results);
        } catch (Exception e) {
            log.error("Error searching navaids", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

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
            log.error("Error fetching navaid", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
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