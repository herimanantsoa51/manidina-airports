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
    private static volatile Map<Integer, List<RouteEdge>> cachedGraph;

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
        maxStops = Math.max(0, Math.min(maxStops, 3));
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
        int expansions = 0;

        while (!queue.isEmpty() && allPaths.size() < 100 && expansions < 2000) {
            PathNode current = queue.poll();
            expansions++;

            if (current.airportId.equals(destAirport.getId())) {
                allPaths.add(current.path);
                continue;
            }

            if (current.stops >= maxStops) {
                continue;
            }

            // Récupérer les routes suivantes
            var nextRoutes = repository.findOutgoingRoutes(current.airportId, 200);
            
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
     * NOUVELLE VERSION: Trouve le plus court chemin avec Dijkstra
     * Utilise la distance géographique comme métrique
     */
    public Map<String, Object> findShortestPath(String fromIdent, String toIdent) {
        log.info("Finding shortest path (distance-based) from {} to {}", fromIdent, toIdent);
        
        // 1. Récupérer les aéroports de départ et d'arrivée
        var fromAirport = airportRepository.findByIdent(fromIdent);
        var toAirport = airportRepository.findByIdent(toIdent);
        
        if (fromAirport == null || toAirport == null) {
            log.error("Airport not found: from={}, to={}", fromIdent, toIdent);
            return null;
        }

        if (fromAirport.getId() == null || toAirport.getId() == null) {
            log.error("Airport ID is null: from={}, to={}", fromAirport.getId(), toAirport.getId());
            return null;
        }
        
        log.info("Source airport: {} (ID={})", fromAirport.getName(), fromAirport.getId());
        log.info("Destination airport: {} (ID={})", toAirport.getName(), toAirport.getId());
        
        // 2. Construire le graphe des routes
        Map<Integer, List<RouteEdge>> graph = buildRouteGraph();
        log.info("Graph built with {} nodes", graph.size());
        
        // 3. Exécuter l'algorithme de Dijkstra
        PathResult path = dijkstra(graph, fromAirport.getId(), toAirport.getId());
        
        if (path == null || path.path.isEmpty()) {
            log.warn("No path found between {} and {}", fromIdent, toIdent);
            return null;
        }
        
        log.info("Path found with {} stops", path.path.size() - 2);
        
        // 4. Construire la réponse avec les détails des aéroports
        List<Map<String, Object>> pathNodes = new ArrayList<>();
        double cumulativeDistance = 0;
        
        for (int i = 0; i < path.path.size(); i++) {
            Integer airportId = path.path.get(i);
            var airport = airportRepository.findById(airportId);
            
            if (airport == null) {
                log.warn("Airport with ID {} not found in path", airportId);
                continue;
            }
            
            Map<String, Object> node = new HashMap<>();
            Map<String, Object> airportInfo = new HashMap<>();
            airportInfo.put("id", airport.getId());
            airportInfo.put("ident", airport.getIdent());
            airportInfo.put("name", airport.getName());
            airportInfo.put("iataCode", airport.getIataCode());
            airportInfo.put("municipality", airport.getMunicipality());
            airportInfo.put("country", airport.getIsoCountry());
            airportInfo.put("latitude", airport.getLatitudeDeg().doubleValue());
            airportInfo.put("longitude", airport.getLongitudeDeg().doubleValue());
            
            node.put("airport", airportInfo);
            
            // Calculer la distance depuis le précédent
            double segmentDistance = 0;
            if (i > 0) {
                var prevAirport = airportRepository.findById(path.path.get(i - 1));
                if (prevAirport != null) {
                    segmentDistance = calculateDistance(
                        prevAirport.getLatitudeDeg().doubleValue(),
                        prevAirport.getLongitudeDeg().doubleValue(),
                        airport.getLatitudeDeg().doubleValue(),
                        airport.getLongitudeDeg().doubleValue()
                    );
                    cumulativeDistance += segmentDistance;
                }
            }
            
            node.put("distance", segmentDistance);
            pathNodes.add(node);
        }
        
        Map<String, Object> response = new HashMap<>();
        response.put("path", pathNodes);
        response.put("totalDistance", cumulativeDistance);
        response.put("stops", path.path.size() - 2);
        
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

    // ========================================================================
    // MÉTHODES PRIVÉES POUR L'ALGORITHME DE DIJKSTRA
    // ========================================================================

    /**
     * Construit le graphe des routes depuis la base de données
     */
    private Map<Integer, List<RouteEdge>> buildRouteGraph() {
        Map<Integer, List<RouteEdge>> graph = cachedGraph;
        if (graph != null) {
            return graph;
        }

        synchronized (RouteService.class) {
            if (cachedGraph != null) {
                return cachedGraph;
            }

            graph = new HashMap<>();
            var allRoutes = repository.findAllForGraph();
            log.info("Processing {} routes for graph", allRoutes.size());

            for (var route : allRoutes) {
                Integer sourceId = (Integer) route.get("source_id");
                Integer destId = (Integer) route.get("dest_id");
                Double sourceLat = (Double) route.get("source_lat");
                Double sourceLon = (Double) route.get("source_lon");
                Double destLat = (Double) route.get("dest_lat");
                Double destLon = (Double) route.get("dest_lon");

                if (sourceId == null || destId == null || sourceLat == null || sourceLon == null
                        || destLat == null || destLon == null) {
                    continue;
                }

                double distance = calculateDistance(sourceLat, sourceLon, destLat, destLon);
                graph.computeIfAbsent(sourceId, k -> new ArrayList<>())
                     .add(new RouteEdge(destId, distance));
            }

            cachedGraph = graph;
            return graph;
        }
    }

    /**
     * Algorithme de Dijkstra pour trouver le plus court chemin
     */
    private PathResult dijkstra(Map<Integer, List<RouteEdge>> graph, Integer start, Integer end) {
        Map<Integer, Double> distances = new HashMap<>();
        Map<Integer, Integer> previous = new HashMap<>();
        PriorityQueue<DijkstraNodeDistance> queue = new PriorityQueue<>(
            Comparator.comparingDouble(n -> n.distance)
        );
        Set<Integer> visited = new HashSet<>();
        
        distances.put(start, 0.0);
        queue.add(new DijkstraNodeDistance(start, 0.0));
        
        while (!queue.isEmpty()) {
            DijkstraNodeDistance current = queue.poll();
            
            if (current.airportId == null) {
                log.warn("Null airport ID in queue");
                continue;
            }
            
            if (visited.contains(current.airportId)) {
                continue;
            }
            
            visited.add(current.airportId);
            
            if (current.airportId.equals(end)) {
                // Reconstruire le chemin
                List<Integer> path = new ArrayList<>();
                Integer at = end;
                while (at != null) {
                    path.add(0, at);
                    at = previous.get(at);
                }
                return new PathResult(path, distances.get(end));
            }
            
            List<RouteEdge> neighbors = graph.get(current.airportId);
            if (neighbors == null) continue;
            
            for (RouteEdge edge : neighbors) {
                if (edge.toAirportId == null) continue;
                if (visited.contains(edge.toAirportId)) continue;
                
                double newDist = distances.get(current.airportId) + edge.distance;
                
                if (newDist < distances.getOrDefault(edge.toAirportId, Double.MAX_VALUE)) {
                    distances.put(edge.toAirportId, newDist);
                    previous.put(edge.toAirportId, current.airportId);
                    queue.add(new DijkstraNodeDistance(edge.toAirportId, newDist));
                }
            }
        }
        
        return null; // Pas de chemin trouvé
    }

    /**
     * Calcule la distance entre deux points géographiques (formule Haversine)
     */
    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371; // Rayon de la Terre en km
        
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                   Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                   Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        return R * c;
    }

    // ========================================================================
    // CLASSES INTERNES
    // ========================================================================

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

    private static class DijkstraNodeDistance {
        Integer airportId;
        Double distance;
        
        DijkstraNodeDistance(Integer airportId, Double distance) {
            this.airportId = airportId;
            this.distance = distance;
        }
    }

    private static class RouteEdge {
        Integer toAirportId;
        Double distance;
        
        RouteEdge(Integer toAirportId, Double distance) {
            this.toAirportId = toAirportId;
            this.distance = distance;
        }
    }

    private static class PathResult {
        List<Integer> path;
        Double totalDistance;
        
        PathResult(List<Integer> path, Double totalDistance) {
            this.path = path;
            this.totalDistance = totalDistance;
        }
    }
}