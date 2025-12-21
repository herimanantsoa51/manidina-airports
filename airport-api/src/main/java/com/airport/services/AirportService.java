package com.airport.services;

import com.airport.models.*;
import com.airport.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class AirportService {
    private static final Logger log = LoggerFactory.getLogger(AirportService.class);
    private final AirportRepository repository = new AirportRepository();
    private final RunwayRepository runwayRepository = new RunwayRepository();
    private final FrequencyRepository frequencyRepository = new FrequencyRepository();
    private final RouteRepository routeRepository = new RouteRepository();
    private final NavaidRepository navaidRepository = new NavaidRepository();

    /**
     * Récupère les aéroports avec filtres
     */
    public Map<String, Object> getAirports(String type, String continent, String country,
                                       String region, Boolean scheduled, 
                                       Integer minElevation, Integer maxElevation,
                                       Integer minRunways, Integer maxRunways,
                                       Integer minRunwayLength, Integer maxRunwayLength,
                                       Integer minDestinations, Integer maxDestinations,
                                       String sortBy, int limit, int offset) {
        log.info("Fetching airports with filters - type:{}, continent:{}, country:{}", 
                type, continent, country);

        var airports = repository.findAirports(type, continent, country, region, 
                                            scheduled, minElevation, maxElevation,
                                            minRunways, maxRunways, minRunwayLength, maxRunwayLength,
                                            minDestinations, maxDestinations,
                                            sortBy, limit, offset);
        int total = repository.countAirports(type, continent, country, region, scheduled,
                                            minElevation, maxElevation, minRunways, maxRunways,
                                            minRunwayLength, maxRunwayLength,
                                            minDestinations, maxDestinations);

        Map<String, Object> response = new HashMap<>();
        response.put("data", airports);
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        response.put("hasMore", (offset + limit) < total);

        return response;
    }

    /**
     * Recherche textuelle d'aéroports
     */
    public Map<String, Object> searchAirports(String query, int limit) {
        log.info("Searching airports with query: {}", query);

        var airports = repository.searchAirports(query, limit);
        
        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", airports);
        response.put("count", airports.size());

        return response;
    }

    /**
     * OPTIMISÉ: Récupère les données pour la carte avec stratégie intelligente
     */
    public Map<String, Object> getMapData(List<String> types, String country, Boolean scheduled,
                                          Double minLat, Double maxLat, 
                                          Double minLon, Double maxLon,String continent,List<String> regions, int limit) {
        log.info("📍 Fetching map data country:{}, scheduled:{}, limit:{}",
                 country, scheduled, limit);

        // Appel optimisé au repository
        var airports = repository.findForMap(types, country, scheduled,
                                             minLat, maxLat, minLon, maxLon,continent,regions,limit);

        // Optionnel: compter le total pour les métadonnées
        int totalInBounds = 0;
        if (minLat != null && maxLat != null && minLon != null && maxLon != null) {
            totalInBounds = repository.countAirportsForMap(types, country, scheduled,
                                                           minLat, maxLat, minLon, maxLon);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("airports", airports);
        response.put("count", airports.size());
        response.put("totalInBounds", totalInBounds);

        // Statistiques par type
        Map<String, Long> typeStats = new HashMap<>();
        airports.forEach(airport -> {
            String airportType = (String) airport.get("type");
            typeStats.put(airportType, typeStats.getOrDefault(airportType, 0L) + 1);
        });
        response.put("typeDistribution", typeStats);

        return response;
    }

    /**
     * NOUVEAU: Récupération par tuiles
     */
    public List<Map<String, Object>> getAirportsByTile(int zoom, int tileX, int tileY,
                                                       List<String> types, String country,
                                                       Boolean scheduled) {
        log.info("🗺️ Fetching airports for tile {}/{}/{}", zoom, tileX, tileY);
        return repository.findByTile(zoom, tileX, tileY, types, country, scheduled);
    }

    /**
     * Détails complets d'un aéroport
     */
    public Map<String, Object> getAirportByIdent(String ident) {
        log.info("Fetching airport details for: {}", ident);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            return null;
        }

        // Enrichir avec des données supplémentaires
        var runways = runwayRepository.findByAirport(ident);
        var frequencies = frequencyRepository.findByAirport(ident);

        // Statistiques de routes - gérer le cas où l'ID est null
        int outgoingRoutes = 0;
        int incomingRoutes = 0;
        
        if (airport.getId() != null) {
            outgoingRoutes = routeRepository.countOutgoingRoutes(airport.getId());
            incomingRoutes = routeRepository.countIncomingRoutes(airport.getId());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("airport", airport);
        response.put("runways", runways);
        response.put("frequencies", frequencies);
        response.put("statistics", Map.of(
            "outgoingRoutes", outgoingRoutes,
            "incomingRoutes", incomingRoutes,
            "totalRoutes", outgoingRoutes + incomingRoutes
        ));

        return response;
    }

    /**
     * Routes au départ/arrivée d'un aéroport
     */
    public Map<String, Object> getAirportRoutes(String ident, String direction, int limit) {
        log.info("Fetching routes for airport: {} (direction: {})", ident, direction);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        List<Map<String, Object>> routes = new java.util.ArrayList<>();
        
        // Gérer le cas où l'ID est null (héliports, petits aéroports sans routes)
        if (airport.getId() != null) {
            if ("incoming".equalsIgnoreCase(direction)) {
                routes = routeRepository.findIncomingRoutes(airport.getId(), limit);
            } else if ("outgoing".equalsIgnoreCase(direction)) {
                routes = routeRepository.findOutgoingRoutes(airport.getId(), limit);
            } else {
                // Both by default
                var outgoing = routeRepository.findOutgoingRoutes(airport.getId(), limit / 2);
                var incoming = routeRepository.findIncomingRoutes(airport.getId(), limit / 2);
                outgoing.addAll(incoming);
                routes = outgoing;
            }
        }

        Map<String, Object> response = new HashMap<>();
        Map<String, Object> airportInfo = new HashMap<>();
        airportInfo.put("ident", airport.getIdent() != null ? airport.getIdent() : "");
        airportInfo.put("name", airport.getName() != null ? airport.getName() : "");
        airportInfo.put("iataCode", airport.getIataCode() != null ? airport.getIataCode() : "");
        response.put("airport", airportInfo);
        response.put("direction", direction != null ? direction : "both");
        response.put("routes", routes);
        response.put("count", routes.size());

        return response;
    }

    /**
     * Pistes d'un aéroport
     */
    public Map<String, Object> getAirportRunways(String ident) {
        log.info("Fetching runways for airport: {}", ident);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        var runways = runwayRepository.findByAirport(ident);

        // Calcul de statistiques
        int totalLength = runways.stream()
            .filter(r -> r.getLengthFt() != null)
            .mapToInt(r -> r.getLengthFt())
            .sum();
        
        long lightedCount = runways.stream()
            .filter(r -> r.getLighted() != null && r.getLighted())
            .count();

        Map<String, Object> response = new HashMap<>();
        Map<String, Object> airportInfo = new HashMap<>();
        airportInfo.put("ident", airport.getIdent() != null ? airport.getIdent() : "");
        airportInfo.put("name", airport.getName() != null ? airport.getName() : "");
        response.put("airport", airportInfo);
        response.put("runways", runways);
        Map<String, Object> stats = new HashMap<>();
        stats.put("count", runways.size());
        stats.put("lighted", lightedCount);
        stats.put("totalLength", totalLength);
        response.put("statistics", stats);

        return response;
    }

    /**
     * Fréquences radio d'un aéroport
     */
    public Map<String, Object> getAirportFrequencies(String ident) {
        log.info("Fetching frequencies for airport: {}", ident);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        var frequencies = frequencyRepository.findByAirport(ident);

        // Grouper par type
        Map<String, Long> byType = new HashMap<>();
        frequencies.forEach(freq -> {
            String type = freq.getType();
            byType.put(type, byType.getOrDefault(type, 0L) + 1);
        });

        Map<String, Object> response = new HashMap<>();
        Map<String, Object> airportInfo = new HashMap<>();
        airportInfo.put("ident", airport.getIdent() != null ? airport.getIdent() : "");
        airportInfo.put("name", airport.getName() != null ? airport.getName() : "");
        response.put("airport", airportInfo);
        response.put("frequencies", frequencies);
        Map<String, Object> stats = new HashMap<>();
        stats.put("count", frequencies.size());
        stats.put("byType", byType);
        response.put("statistics", stats);

        return response;
    }

    /**
     * Aéroports à proximité
     */
    public Map<String, Object> getNearbyAirports(String ident, int radiusKm, int limit) {
        log.info("Finding airports near {} within {}km", ident, radiusKm);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        var nearby = repository.findNearby(ident, radiusKm, limit);

        Map<String, Object> response = new HashMap<>();
        Map<String, Object> center = new HashMap<>();
        center.put("ident", airport.getIdent() != null ? airport.getIdent() : "");
        center.put("name", airport.getName() != null ? airport.getName() : "");
        center.put("latitude", airport.getLatitudeDeg());
        center.put("longitude", airport.getLongitudeDeg());
        response.put("center", center);
        response.put("radiusKm", radiusKm);
        response.put("airports", nearby);
        response.put("count", nearby.size());

        return response;
    }

    /**
     * Navaids à proximité d'un aéroport
     */
    public Map<String, Object> getNearbyNavaids(String ident, int radiusKm) {
        log.info("Finding navaids near {} within {}km", ident, radiusKm);

        var airport = repository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        var navaids = navaidRepository.findNearLocation(
            airport.getLatitudeDeg().doubleValue(),
            airport.getLongitudeDeg().doubleValue(),
            radiusKm
        );

        Map<String, Object> response = new HashMap<>();
        Map<String, Object> center = new HashMap<>();
        center.put("ident", airport.getIdent() != null ? airport.getIdent() : "");
        center.put("name", airport.getName() != null ? airport.getName() : "");
        center.put("latitude", airport.getLatitudeDeg());
        center.put("longitude", airport.getLongitudeDeg());
        response.put("center", center);
        response.put("radiusKm", radiusKm);
        response.put("navaids", navaids);
        response.put("count", navaids.size());

        return response;
    }
}