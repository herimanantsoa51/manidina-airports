package com.airport.services;

import com.airport.repositories.RouteRepository;
import com.airport.repositories.AirportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;


public class RouteService {
    private static final Logger log = LoggerFactory.getLogger(RouteService.class);
    private final RouteRepository repository = new RouteRepository();
    private final AirportRepository airportRepository = new AirportRepository();

    /**
     * Liste des routes avec filtres
     */
    public Map<String, Object> getRoutes(String airline, Integer stops,
                                         Boolean codeshare, int limit, int offset) {
        log.info("Fetching routes - airline:{}, stops:{}", airline, stops);

        var routes = repository.findRoutes(airline, stops, codeshare, limit, offset);

        Map<String, Object> response = new HashMap<>();
        response.put("data", routes);
        response.put("limit", limit);
        response.put("offset", offset);

        return response;
    }

    /**
     * Recherche de routes entre deux aéroports
     */
    public Map<String, Object> searchRoutes(String origin, String destination) {
        log.info("Searching routes from {} to {}", origin, destination);

        var routes = repository.findBetweenAirports(origin, destination);

        Map<String, Object> response = new HashMap<>();
        response.put("origin", origin);
        response.put("destination", destination);
        response.put("routes", routes);
        response.put("count", routes.size());
        response.put("directRoutes", routes.stream()
            .filter(r -> (Integer) r.get("stops") == 0)
            .count());

        return response;
    }

    /**
     * Trouve tous les chemins possibles entre deux aéroports
     * (BFS avec limitation d'escales)
     */
    public Map<String, Object> findAllRoutesBetween(String from, String to, int maxStops) {
        log.info("Finding all paths from {} to {} (max {} stops)", from, to, maxStops);

        var originAirport = airportRepository.findByIdent(from);
        var destAirport = airportRepository.findByIdent(to);

        if (originAirport == null || destAirport == null) {
            throw new RuntimeException("Airport not found");
        }

        List<List<Map<String, Object>>> allPaths = new ArrayList<>();
        
        // BFS pour trouver tous les chemins
        Queue<PathNode> queue = new LinkedList<>();
        queue.add(new PathNode(originAirport.getId(), new ArrayList<>(), 0));

        while (!queue.isEmpty() && allPaths.size() < 100) {
            PathNode current = queue.poll();

            if (current.airportId.equals(destAirport.getId())) {
                allPaths.add(current.path);
                continue;
            }

            if (current.stops >= maxStops) {
                continue;
            }

            // Récupérer les routes suivantes
            var nextRoutes = repository.findOutgoingRoutes(current.airportId, 1000);
            
            for (var route : nextRoutes) {
                @SuppressWarnings("unchecked")
                Map<String, Object> dest = (Map<String, Object>) route.get("destination");
                Integer nextAirportId = (Integer) dest.get("id");
                
                // Éviter les cycles
                boolean alreadyVisited = current.path.stream()
                    .anyMatch(r -> {
                        @SuppressWarnings("unchecked")
                        Map<String, Object> d = (Map<String, Object>) r.get("destination");
                        return d.get("id").equals(nextAirportId);
                    });

                if (!alreadyVisited) {
                    List<Map<String, Object>> newPath = new ArrayList<>(current.path);
                    newPath.add(route);
                    queue.add(new PathNode(nextAirportId, newPath, current.stops + 1));
                }
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("origin", Map.of(
            "ident", originAirport.getIdent(),
            "name", originAirport.getName()
        ));
        response.put("destination", Map.of(
            "ident", destAirport.getIdent(),
            "name", destAirport.getName()
        ));
        response.put("maxStops", maxStops);
        response.put("paths", allPaths);
        response.put("count", allPaths.size());

        return response;
    }

    /**
     * Calcule le plus court chemin (Dijkstra simplifié)
     * Utilise le nombre d'escales comme métrique
     */
    public Map<String, Object> findShortestPath(String from, String to) {
        log.info("Finding shortest path from {} to {}", from, to);

        var originAirport = airportRepository.findByIdent(from);
        var destAirport = airportRepository.findByIdent(to);

        if (originAirport == null || destAirport == null) {
            return null;
        }

        // Dijkstra avec nombre d'escales comme distance
        Map<Integer, Integer> distances = new HashMap<>();
        Map<Integer, Integer> previous = new HashMap<>();
        PriorityQueue<DijkstraNode> pq = new PriorityQueue<>(
            Comparator.comparingInt(n -> n.distance)
        );

        distances.put(originAirport.getId(), 0);
        pq.add(new DijkstraNode(originAirport.getId(), 0));

        Set<Integer> visited = new HashSet<>();

        while (!pq.isEmpty()) {
            DijkstraNode current = pq.poll();

            if (current.airportId.equals(destAirport.getId())) {
                break;
            }

            if (visited.contains(current.airportId)) {
                continue;
            }
            visited.add(current.airportId);

            var nextRoutes = repository.findOutgoingRoutes(current.airportId, 1000);
            
            for (var route : nextRoutes) {
                @SuppressWarnings("unchecked")
                Map<String, Object> dest = (Map<String, Object>) route.get("destination");
                Integer nextAirportId = (Integer) dest.get("id");
                
                int newDistance = current.distance + 1;

                if (newDistance < distances.getOrDefault(nextAirportId, Integer.MAX_VALUE)) {
                    distances.put(nextAirportId, newDistance);
                    previous.put(nextAirportId, current.airportId);
                    pq.add(new DijkstraNode(nextAirportId, newDistance));
                }
            }
        }

        // Reconstruire le chemin
        if (!distances.containsKey(destAirport.getId())) {
            return null;
        }

        List<Integer> path = new ArrayList<>();
        Integer current = destAirport.getId();
        while (current != null) {
            path.add(0, current);
            current = previous.get(current);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("origin", Map.of(
            "ident", originAirport.getIdent(),
            "name", originAirport.getName()
        ));
        response.put("destination", Map.of(
            "ident", destAirport.getIdent(),
            "name", destAirport.getName()
        ));
        response.put("stops", distances.get(destAirport.getId()));
        response.put("pathIds", path);

        return response;
    }

    /**
     * Destinations groupées depuis un aéroport
     */
    public Map<String, Object> getGroupedDestinations(String ident, int limit) {
        log.info("Fetching grouped destinations for {}", ident);

        var airport = airportRepository.findByIdent(ident);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + ident);
        }

        var destinations = repository.findGroupedDestinations(airport.getId(), limit);

        Map<String, Object> airportInfo = new HashMap<>();
        airportInfo.put("ident", airport.getIdent());
        airportInfo.put("name", airport.getName());
        airportInfo.put("iataCode", airport.getIataCode());

        Map<String, Object> response = new HashMap<>();
        response.put("airport", airportInfo);
        response.put("destinations", destinations);
        response.put("count", destinations.size());

        return response;
    }

    /**
     * Détails des routes entre deux aéroports
     */
    public Map<String, Object> getRouteDetails(String source, String destination) {
        log.info("Fetching route details from {} to {}", source, destination);

        var sourceAirport = airportRepository.findByIdent(source);
        var destAirport = airportRepository.findByIdent(destination);

        if (sourceAirport == null || destAirport == null) {
            throw new RuntimeException("Airport not found");
        }

        var routes = repository.findRouteDetails(source, destination);

        Map<String, Object> sourceInfo = new HashMap<>();
        sourceInfo.put("ident", sourceAirport.getIdent());
        sourceInfo.put("name", sourceAirport.getName());
        sourceInfo.put("iataCode", sourceAirport.getIataCode());
        sourceInfo.put("icaoCode", sourceAirport.getIcaoCode());
        sourceInfo.put("city", sourceAirport.getMunicipality());
        sourceInfo.put("country", sourceAirport.getIsoCountry());
        sourceInfo.put("latitude", sourceAirport.getLatitudeDeg());
        sourceInfo.put("longitude", sourceAirport.getLongitudeDeg());

        Map<String, Object> destInfo = new HashMap<>();
        destInfo.put("ident", destAirport.getIdent());
        destInfo.put("name", destAirport.getName());
        destInfo.put("iataCode", destAirport.getIataCode());
        destInfo.put("icaoCode", destAirport.getIcaoCode());
        destInfo.put("city", destAirport.getMunicipality());
        destInfo.put("country", destAirport.getIsoCountry());
        destInfo.put("latitude", destAirport.getLatitudeDeg());
        destInfo.put("longitude", destAirport.getLongitudeDeg());

        Map<String, Object> response = new HashMap<>();
        response.put("source", sourceInfo);
        response.put("destination", destInfo);
        response.put("operators", routes);
        response.put("operatorCount", routes.size());

        return response;
    }

    // Classes internes pour BFS et Dijkstra
    private static class PathNode {
        Integer airportId;
        List<Map<String, Object>> path;
        int stops;

        PathNode(Integer airportId, List<Map<String, Object>> path, int stops) {
            this.airportId = airportId;
            this.path = path;
            this.stops = stops;
        }
    }

    private static class DijkstraNode {
        Integer airportId;
        int distance;

        DijkstraNode(Integer airportId, int distance) {
            this.airportId = airportId;
            this.distance = distance;
        }
    }
}