package com.airport.controllers;

import com.airport.repositories.RouteRepository;
import com.airport.services.RouteService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

public class RouteController {
    private static final Logger log = LoggerFactory.getLogger(RouteController.class);
    private static final RouteService service = new RouteService();
    private static final RouteRepository routeRepo = new RouteRepository();

    /**
     * Liste et recherche de routes avec filtres avancés
     * GET /api/routes
     */
    public static void getRoutesSearch(Context ctx) {
        try {
            // Récupération des paramètres
            String sourceCountry = ctx.queryParam("sourceCountry");
            String destCountry = ctx.queryParam("destCountry");
            String airlineCountry = ctx.queryParam("airlineCountry");
            String source = ctx.queryParam("source");
            String destination = ctx.queryParam("destination");
            Boolean directOnly = ctx.queryParamAsClass("directOnly", Boolean.class).getOrDefault(false);
            Integer minStops = ctx.queryParamAsClass("minStops", Integer.class).getOrDefault(null);
            Integer maxStops = ctx.queryParamAsClass("maxStops", Integer.class).getOrDefault(null);
            Integer aircraftId = ctx.queryParamAsClass("aircraftId", Integer.class).getOrDefault(null);
            String routeType = ctx.queryParam("routeType"); // NOUVEAU: roundtrip ou outbound_only
            int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            log.info("Route search - source: {}, dest: {}, routeType: {}", source, destination, routeType);

            // Appel au repository avec le nouveau paramètre
            var routes = routeRepo.searchAdvanced(
                sourceCountry, destCountry, airlineCountry, 
                source, destination, aircraftId, directOnly,
                minStops, maxStops, routeType, limit, offset
            );
            
            int total = routeRepo.countAdvanced(
                sourceCountry, destCountry, airlineCountry,
                source, destination, aircraftId, directOnly,
                minStops, maxStops, routeType
            );

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("data", routes);
            response.put("count", routes.size());
            response.put("total", total);
            response.put("limit", limit);
            response.put("offset", offset);

            ctx.json(response);

        } catch (Exception e) {
            log.error("Error searching routes", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }

    private static Map<String, String> errorResponse(Exception e) {
        Map<String, String> error = new HashMap<>();
        error.put("error", e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName());
        return error;
    }

    /**
     * GET /api/routes?airline=AF&stops=0&limit=100
     */
    public static void getRoutes(Context ctx) {
        try {
            String airline = ctx.queryParam("airline");
            Integer stops = ctx.queryParamAsClass("stops", Integer.class).getOrDefault(0);
            Boolean codeshare = ctx.queryParamAsClass("codeshare", Boolean.class).getOrDefault(false);
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(500);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var routes = service.getRoutes(airline, stops, codeshare, limit, offset);
            ctx.json(routes);
        } catch (Exception e) {
            log.error("Error fetching routes", e);
            ctx.status(500).json(errorResponse(e));
        }
    }

    /**
     * GET /api/routes/search?origin=CDG&destination=JFK
     */
    public static void searchRoutes(Context ctx) {
        try {
            String origin = ctx.queryParam("origin");
            String destination = ctx.queryParam("destination");
            
            if (origin == null || destination == null) {
                ctx.status(400).json(Map.of(
                    "error", "Both 'origin' and 'destination' parameters required"
                ));
                return;
            }

            var routes = service.searchRoutes(origin, destination);
            ctx.json(routes);
        } catch (Exception e) {
            log.error("Error searching routes", e);
            ctx.status(500).json(errorResponse(e));
        }
    }

    /**
     * GET /api/routes/between?from=CDG&to=JFK
     */
    public static void getRoutesBetween(Context ctx) {
        try {
            String from = ctx.queryParam("from");
            String to = ctx.queryParam("to");
            Integer maxStops = ctx.queryParamAsClass("maxStops", Integer.class).getOrDefault(2);
            
            if (from == null || to == null) {
                ctx.status(400).json(Map.of(
                    "error", "Both 'from' and 'to' parameters required"
                ));
                return;
            }

            var paths = service.findAllRoutesBetween(from, to, maxStops);
            ctx.json(paths);
        } catch (Exception e) {
            log.error("Error finding routes between airports", e);
            ctx.status(500).json(errorResponse(e));
        }
    }

    // /**
    //  * GET /api/routes/shortest-path?from=CDG&to=SYD
    //  */
    // public static void getShortestPath(Context ctx) {
    //     try {
    //         String from = ctx.queryParam("from");
    //         String to = ctx.queryParam("to");
            
    //         if (from == null || to == null) {
    //             ctx.status(400).json(Map.of(
    //                 "error", "Both 'from' and 'to' parameters required"
    //             ));
    //             return;
    //         }

    //         var path = service.findShortestPath(from, to);
    //         if (path == null) {
    //             ctx.status(404).json(Map.of(
    //                 "error", "No path found between these airports"
    //             ));
    //             return;
    //         }
            
    //         ctx.json(path);
    //     } catch (Exception e) {
    //         log.error("Error calculating shortest path", e);
    //         ctx.status(500).json(errorResponse(e));
    //     }
    // }

    /**
     * GET /api/routes/destinations/{ident}
     */
    public static void getGroupedDestinations(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(200);

            var destinations = service.getGroupedDestinations(ident, limit);
            ctx.json(destinations);
        } catch (Exception e) {
            log.error("Error fetching grouped destinations", e);
            ctx.status(500).json(errorResponse(e));
        }
    }

    /**
     * GET /api/routes/details/{source}/{destination}
     */
    public static void getRouteDetails(Context ctx) {
        try {
            String source = ctx.pathParam("source");
            String destination = ctx.pathParam("destination");

            var details = service.getRouteDetails(source, destination);
            ctx.json(details);
        } catch (Exception e) {
            log.error("Error fetching route details", e);
            ctx.status(500).json(errorResponse(e));
        }
    }

    // src/main/java/com/airport/controllers/RouteController.java
// AJOUTER cette méthode dans votre RouteController existant

/**
 * GET /api/routes/shortest-path?from=CDG&to=JFK
 * Trouve le plus court chemin entre deux aéroports en utilisant Dijkstra
 */
    public static void getShortestPath(Context ctx) {
        try {
            String from = ctx.queryParam("from");
            String to = ctx.queryParam("to");
            
            if (from == null || from.isBlank() || to == null || to.isBlank()) {
                ctx.status(400).json(Map.of(
                    "error", "Parameters 'from' and 'to' are required"
                ));
                return;
            }
            
            log.info("Finding shortest path from {} to {}", from, to);
            
            var result = service.findShortestPath(from, to);
            
            if (result == null) {
                ctx.status(404).json(Map.of(
                    "error", "No path found between these airports"
                ));
                return;
            }
            
            ctx.json(result);
            
        } catch (Exception e) {
            log.error("Error finding shortest path", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }
}