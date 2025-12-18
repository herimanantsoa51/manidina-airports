package com.airport.services;

import java.util.HashMap;
import java.util.Map;
import java.util.List;

import com.airport.models.Navaid;
import com.airport.repositories.NavaidRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class NavaidService {
    private static final Logger log = LoggerFactory.getLogger(NavaidService.class);
    private final NavaidRepository repository = new NavaidRepository();

    /**
     * Liste des navaids avec filtres et bounds
     */
    public Map<String, Object> getNavaids(String type, String country, Double minLat, Double maxLat,
                                           Double minLon, Double maxLon, int limit, int offset) {
        log.info("Fetching navaids - type:{}, country:{}, bounds:[{},{},{},{}]", 
                 type, country, minLat, maxLat, minLon, maxLon);

        var navaids = repository.findNavaids(type, country, minLat, maxLat, minLon, maxLon, limit, offset);
        int total = repository.countNavaids(type, country, minLat, maxLat, minLon, maxLon);

        Map<String, Object> response = new HashMap<>();
        response.put("data", navaids);
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        response.put("hasMore", (offset + limit) < total);

        return response;
    }

    /**
     * Données optimisées pour la carte
     */
    public Map<String, Object> getMapData(String type, Double minLat, Double maxLat,
                                           Double minLon, Double maxLon, int limit) {
        log.info("Fetching navaids for map - type:{}, bounds:[{},{},{},{}], limit:{}", 
                 type, minLat, maxLat, minLon, maxLon, limit);

        var navaids = repository.findForMap(type, minLat, maxLat, minLon, maxLon, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("navaids", navaids);
        response.put("count", navaids.size());
        response.put("limit", limit);

        return response;
    }

    /**
     * NOUVEAU: Navaids avec clustering côté serveur
     */
    public List<Map<String, Object>> getClusteredNavaids(String type, Double minLat, Double maxLat,
                                                           Double minLon, Double maxLon, 
                                                           int zoom, int maxPoints) {
        log.info("Fetching clustered navaids - type:{}, bounds:[{},{},{},{}], zoom:{}", 
                 type, minLat, maxLat, minLon, maxLon, zoom);

        return repository.findClustered(type, minLat, maxLat, minLon, maxLon, zoom, maxPoints);
    }

    /**
     * Recherche textuelle de navaids
     */
    public Map<String, Object> searchNavaids(String query, int limit) {
        log.info("Searching navaids with query: {}", query);

        var navaids = repository.searchNavaids(query, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", navaids);
        response.put("count", navaids.size());

        return response;
    }

    /**
     * Détails d'un navaid
     */
    public Navaid getNavaidById(Integer id) {
        log.info("Fetching navaid details for id: {}", id);
        return repository.findById(id);
    }
}

