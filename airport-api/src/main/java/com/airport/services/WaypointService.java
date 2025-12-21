package com.airport.services;

import com.airport.models.*;
import com.airport.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

// ============= WAYPOINT SERVICE =============
public class WaypointService {
    private static final Logger log = LoggerFactory.getLogger(WaypointService.class);
    private final WaypointRepository repository = new WaypointRepository();

    /**
     * Liste des waypoints avec filtres et bounds
     */
    public Map<String, Object> getWaypoints(String country, Double minLat, Double maxLat,
                                             Double minLon, Double maxLon, int limit, int offset) {
        log.info("Fetching waypoints - country:{}, bounds:[{},{},{},{}]", 
                 country, minLat, maxLat, minLon, maxLon);

        var waypoints = repository.findWaypoints(country, minLat, maxLat, minLon, maxLon, limit, offset);
        int total = repository.countWaypoints(country, minLat, maxLat, minLon, maxLon);

        Map<String, Object> response = new HashMap<>();
        response.put("data", waypoints);
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        response.put("hasMore", (offset + limit) < total);

        return response;
    }

    /**
     * Données optimisées pour la carte
     */
    public Map<String, Object> getMapData(String country,Double minLat, Double maxLat,
                                           Double minLon, Double maxLon, int limit) {
        log.info("Fetching waypoints for map - bounds:[{},{},{},{}], limit:{}", 
                 minLat, maxLat, minLon, maxLon, limit);

        var waypoints = repository.findForMap(country,minLat, maxLat, minLon, maxLon, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("waypoints", waypoints);
        response.put("count", waypoints.size());
        response.put("limit", limit);

        return response;
    }

    /**
     * Récupère un waypoint par ID
     */
    public Waypoint getWaypointById(int id) {
        log.info("Fetching waypoint by id: {}", id);
        return repository.findById(id);
    }

    /**
     * Recherche textuelle de waypoints
     */
    public Map<String, Object> searchWaypoints(String query, int limit) {
        log.info("Searching waypoints with query: {}", query);

        var waypoints = repository.searchWaypoints(query, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", waypoints);
        response.put("count", waypoints.size());

        return response;
    }

    /**
     * Waypoints proches d'un point
     */
    public Map<String, Object> getNearbyWaypoints(double lat, double lon, int radiusKm, int limit) {
        log.info("Finding waypoints near ({}, {}) within {}km", lat, lon, radiusKm);

        var waypoints = repository.findNearLocation(lat, lon, radiusKm, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("center", Map.of(
            "latitude", lat,
            "longitude", lon
        ));
        response.put("radiusKm", radiusKm);
        response.put("waypoints", waypoints);
        response.put("count", waypoints.size());

        return response;
    }

    /**
     * Waypoints d'un pays
     */
    public Map<String, Object> getWaypointsByCountry(String countryCode, int limit) {
        log.info("Fetching waypoints for country: {}", countryCode);

        var waypoints = repository.findByCountry(countryCode, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("countryCode", countryCode);
        response.put("waypoints", waypoints);
        response.put("count", waypoints.size());

        return response;
    }

    /**
     * Statistiques des waypoints
     */
    public Map<String, Object> getWaypointStats() {
        log.info("Fetching waypoint statistics");

        var byCountry = repository.getWaypointsByCountry();
        int total = repository.countWaypoints(null, null, null, null, null);

        Map<String, Object> response = new HashMap<>();
        response.put("total", total);
        response.put("byCountry", byCountry);

        return response;
    }

    /**
     * NOUVEAU: Waypoints avec clustering côté serveur
     */
    public List<Map<String, Object>> getClusteredWaypoints(Double minLat, Double maxLat,
                                                             Double minLon, Double maxLon, 
                                                             int zoom, int maxPoints) {
        log.info("Fetching clustered waypoints - bounds:[{},{},{},{}], zoom:{}", 
                 minLat, maxLat, minLon, maxLon, zoom);

        return repository.findClustered(minLat, maxLat, minLon, maxLon, zoom, maxPoints);
    }
}

// ============= AIRPORT COMMENT SERVICE =============
