package com.airport.controllers;

import com.airport.services.*;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class WaypointController {
    private static final Logger log = LoggerFactory.getLogger(WaypointController.class);
    private static final WaypointService service = new WaypointService();

    /**
     * GET /api/waypoints?country=FR&minLat=...&maxLat=...&minLon=...&maxLon=...&limit=100
     */
    public static void getWaypoints(Context ctx) {
        try {
            String country = ctx.queryParam("country");
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var waypoints = service.getWaypoints(country, minLat, maxLat, minLon, maxLon, limit, offset);
            ctx.json(waypoints);

        } catch (Exception e) {
            log.error("Error fetching waypoints", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/map-data?minLat=...&maxLat=...&minLon=...&maxLon=...&limit=500
     */
    public static void getMapData(Context ctx) {
        try {
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(500);
            String country = ctx.queryParam("country");

            var data = service.getMapData(country,minLat, maxLat, minLon, maxLon, limit);
            ctx.json(data);

        } catch (Exception e) {
            log.error("Error fetching waypoints for map", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/{id}
     */
    public static void getWaypointById(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            var waypoint = service.getWaypointById(id);
            
            if (waypoint == null) {
                ctx.status(404).json(java.util.Map.of("error", "Waypoint not found"));
                return;
            }
            
            ctx.json(waypoint);

        } catch (NumberFormatException e) {
            ctx.status(400).json(java.util.Map.of("error", "Invalid waypoint ID"));
        } catch (Exception e) {
            log.error("Error fetching waypoint by id", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/search?q=PARIS
     */
    public static void searchWaypoints(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' is required"));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchWaypoints(query, limit);
            ctx.json(results);

        } catch (Exception e) {
            log.error("Error searching waypoints", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/nearby?lat=48.8566&lon=2.3522&radius=50
     */
    public static void getNearbyWaypoints(Context ctx) {
        try {
            Double lat = ctx.queryParamAsClass("lat", Double.class).getOrDefault(null);
            Double lon = ctx.queryParamAsClass("lon", Double.class).getOrDefault(null);

            if (lat == null || lon == null) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameters 'lat' and 'lon' are required"
                ));
                return;
            }

            Integer radiusKm = ctx.queryParamAsClass("radius", Integer.class).getOrDefault(50);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

            var waypoints = service.getNearbyWaypoints(lat, lon, radiusKm, limit);
            ctx.json(waypoints);

        } catch (Exception e) {
            log.error("Error finding nearby waypoints", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/country/{code}
     */
    public static void getWaypointsByCountry(Context ctx) {
        try {
            String countryCode = ctx.pathParam("code");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(500);

            var waypoints = service.getWaypointsByCountry(countryCode, limit);
            ctx.json(waypoints);

        } catch (Exception e) {
            log.error("Error fetching waypoints by country", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/waypoints/statistics
     */
    public static void getWaypointStatistics(Context ctx) {
        try {
            var stats = service.getWaypointStats();
            ctx.json(stats);

        } catch (Exception e) {
            log.error("Error fetching waypoint statistics", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * NOUVEAU: GET /api/waypoints/clustered?minLat=...&maxLat=...&minLon=...&maxLon=...&zoom=8
     * Retourne les waypoints avec clustering côté serveur pour optimiser les performances
     */
    public static void getClustered(Context ctx) {
        try {
            Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
            Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
            Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
            Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
            Integer zoom = ctx.queryParamAsClass("zoom", Integer.class).getOrDefault(8);
            Integer maxPoints = ctx.queryParamAsClass("maxPoints", Integer.class).getOrDefault(1000);

            var clusters = service.getClusteredWaypoints(minLat, maxLat, minLon, maxLon, zoom, maxPoints);
            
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
            log.error("Error fetching clustered waypoints", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}

