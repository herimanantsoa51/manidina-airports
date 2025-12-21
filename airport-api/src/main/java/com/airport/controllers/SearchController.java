package com.airport.controllers;

import com.airport.repositories.*;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.SQLException;
import java.util.*;

public class SearchController {
    private static final Logger log = LoggerFactory.getLogger(SearchController.class);
    
    private static final AirportRepository airportRepo = new AirportRepository();
    private static final AirlineRepository airlineRepo = new AirlineRepository();
    private static final AircraftRepository aircraftRepo = new AircraftRepository();
    private static final NavaidRepository navaidRepo = new NavaidRepository();
    private static final WaypointRepository waypointRepo = new WaypointRepository();
    private static final CountryRepository countryRepo = new CountryRepository();
    private static final RegionRepository regionRepo = new RegionRepository();
    private static final RouteRepository routeRepo = new RouteRepository();

    /**
     * Recherche globale multi-entités
     */
    public static void globalSearch(Context ctx) {
        String query = ctx.queryParam("q");
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10);

        if (query == null || query.isBlank()) {
            ctx.status(400).json(Map.of("error", "Query parameter 'q' is required"));
            return;
        }

        Map<String, Object> results = new LinkedHashMap<>();
        
        // Recherche dans toutes les entités
        results.put("airports", airportRepo.searchAirports(query, limit));
        results.put("airlines", airlineRepo.searchAirlines(query, limit));
        results.put("aircraft", aircraftRepo.searchAircraft(query, limit));
        results.put("navaids", navaidRepo.searchNavaids(query, limit));
        results.put("waypoints", waypointRepo.searchWaypoints(query, limit));

        // Compter les résultats
        int totalResults = 
            ((List<?>) results.get("airports")).size() +
            ((List<?>) results.get("airlines")).size() +
            ((List<?>) results.get("aircraft")).size() +
            ((List<?>) results.get("navaids")).size() +
            ((List<?>) results.get("waypoints")).size();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("query", query);
        response.put("totalResults", totalResults);
        response.put("results", results);

        ctx.json(response);
    }

    /**
     * Recherche avancée avec filtres complexes
     */
    // public static void advancedSearch(Context ctx) {
    //     String entityType = ctx.queryParam("entity");
        
    //     if (entityType == null || entityType.isBlank()) {
    //         ctx.status(400).json(Map.of("error", "Parameter 'entity' is required"));
    //         return;
    //     }

    //     Map<String, Object> response = new LinkedHashMap<>();

    //     try {
    //         switch (entityType.toLowerCase()) {
    //             case "airports":
    //                 response = searchAirportsAdvanced(ctx);
    //                 break;
    //             case "routes":
    //                 response = searchRoutesAdvanced(ctx);
    //                 break;
    //             case "aircraft":
    //                 response = searchAircraftAdvanced(ctx);
    //                 break;
    //             case "navaids":
    //                 response = searchNavaidsAdvanced(ctx);
    //                 break;
    //             case "waypoints":
    //                 response = searchWaypointsAdvanced(ctx);
    //                 break;
    //             default:
    //                 ctx.status(400).json(Map.of("error", "Invalid entity type"));
    //                 return;
    //         }

    //         ctx.json(response);

    //     } catch (Exception e) {
    //         log.error("Error in advanced search", e);
    //         ctx.status(500).json(Map.of("error", e.getMessage()));
    //     }
    // }

    /**
     * Recherche avancée aéroports
     */
    // private static Map<String, Object> searchAirportsAdvanced(Context ctx) {
    //     String type = ctx.queryParam("type");
    //     String continent = ctx.queryParam("continent");
    //     String country = ctx.queryParam("country");
    //     String region = ctx.queryParam("region");
    //     Boolean scheduled = ctx.queryParamAsClass("scheduled", Boolean.class).getOrDefault(null);
    //     String sortBy = ctx.queryParam("sort");
    //     int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
    //     int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

    //     var airports = airportRepo.findAirports(type, continent, country, region, scheduled, sortBy, limit, offset);
    //     int total = airportRepo.countAirports(type, continent, country, region, scheduled);

    //     Map<String, Object> response = new LinkedHashMap<>();
    //     response.put("data", airports);
    //     response.put("count", airports.size());
    //     response.put("total", total);
    //     response.put("limit", limit);
    //     response.put("offset", offset);
        
    //     return response;
    // }

    /**
     * Recherche avancée routes (avec jointures complexes)
     */
    private static Map<String, Object> searchRoutesAdvanced(Context ctx) throws SQLException {
        String sourceCountry = ctx.queryParam("sourceCountry");
        String destCountry = ctx.queryParam("destCountry");
        String airlineCountry = ctx.queryParam("airlineCountry");
        Integer aircraftId = ctx.queryParamAsClass("aircraftId", Integer.class).getOrDefault(null);
        Boolean directOnly = ctx.queryParamAsClass("directOnly", Boolean.class).getOrDefault(false);
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
        int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

        var routes = routeRepo.searchAdvanced(sourceCountry, destCountry, airlineCountry, aircraftId, directOnly, limit, offset);
        int total = routeRepo.countAdvanced(sourceCountry, destCountry, airlineCountry, aircraftId, directOnly);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("data", routes);
        response.put("count", routes.size());
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        
        return response;
    }

    /**
     * Recherche avancée avions
     */
    private static Map<String, Object> searchAircraftAdvanced(Context ctx) {
        String query = ctx.queryParam("q");
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
        int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

        var aircraft = query != null && !query.isBlank() 
            ? aircraftRepo.searchAircraft(query, limit)
            : aircraftRepo.findAircraft(limit, offset);
        
        int total = aircraftRepo.countAircraft();

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("data", aircraft);
        response.put("count", aircraft.size());
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        
        return response;
    }

    /**
     * Recherche avancée navaids
     */
    private static Map<String, Object> searchNavaidsAdvanced(Context ctx) {
        String type = ctx.queryParam("type");
        String country = ctx.queryParam("country");
        Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
        Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
        Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
        Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
        int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

        var navaids = navaidRepo.findNavaids(type, country, minLat, maxLat, minLon, maxLon, limit, offset);
        int total = navaidRepo.countNavaids(type, country, minLat, maxLat, minLon, maxLon);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("data", navaids);
        response.put("count", navaids.size());
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        
        return response;
    }

    /**
     * Recherche avancée waypoints
     */
    private static Map<String, Object> searchWaypointsAdvanced(Context ctx) throws SQLException {
        String country = ctx.queryParam("country");
        Double minLat = ctx.queryParamAsClass("minLat", Double.class).getOrDefault(null);
        Double maxLat = ctx.queryParamAsClass("maxLat", Double.class).getOrDefault(null);
        Double minLon = ctx.queryParamAsClass("minLon", Double.class).getOrDefault(null);
        Double maxLon = ctx.queryParamAsClass("maxLon", Double.class).getOrDefault(null);
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
        int offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

        var waypoints = waypointRepo.findWaypoints(country, minLat, maxLat, minLon, maxLon, limit, offset);
        int total = waypointRepo.countWaypoints(country, minLat, maxLat, minLon, maxLon);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("data", waypoints);
        response.put("count", waypoints.size());
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        
        return response;
    }

    /**
     * Requêtes analytiques spécialisées
     */
    public static void analyticsQuery(Context ctx) {
        String queryType = ctx.queryParam("type");

        if (queryType == null || queryType.isBlank()) {
            ctx.status(400).json(Map.of("error", "Parameter 'type' is required"));
            return;
        }

        try {
            Map<String, Object> result = switch (queryType.toLowerCase()) {
                case "aircraft_by_country" -> getAircraftByCountry(ctx);
                case "routes_by_aircraft" -> getRoutesByAircraft(ctx);
                case "busiest_airports" -> getBusiestAirports(ctx);
                case "airline_coverage" -> getAirlineCoverage(ctx);
                default -> Map.of("error", "Invalid query type");
            };

            ctx.json(result);

        } catch (Exception e) {
            log.error("Error in analytics query", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Trouve tous les avions passant par un pays
     */
    private static Map<String, Object> getAircraftByCountry(Context ctx) throws SQLException {
        String countryCode = ctx.queryParam("country");
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

        if (countryCode == null || countryCode.isBlank()) {
            return Map.of("error", "Parameter 'country' is required");
        }

        var result = routeRepo.getAircraftByCountry(countryCode, limit);

        return Map.of(
            "country", countryCode,
            "aircraft", result,
            "count", result.size()
        );
    }

    /**
     * Routes utilisant un type d'avion spécifique
     */
    private static Map<String, Object> getRoutesByAircraft(Context ctx) throws SQLException {
        Integer aircraftId = ctx.queryParamAsClass("aircraftId", Integer.class).getOrDefault(null);
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

        if (aircraftId == null) {
            return Map.of("error", "Parameter 'aircraftId' is required");
        }

        var aircraft = aircraftRepo.findById(aircraftId);
        if (aircraft == null) {
            return Map.of("error", "Aircraft not found");
        }

        var routes = aircraftRepo.findRoutesByAircraftId(aircraftId);

        return Map.of(
            "aircraft", aircraft,
            "routes", routes,
            "count", routes.size()
        );
    }

    /**
     * Aéroports les plus connectés
     */
    private static Map<String, Object> getBusiestAirports(Context ctx) throws SQLException {
        int limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
        var result = routeRepo.getBusiestAirports(limit);

        return Map.of(
            "airports", result,
            "count", result.size()
        );
    }

    /**
     * Couverture géographique d'une compagnie
     */
    private static Map<String, Object> getAirlineCoverage(Context ctx) throws SQLException {
        Integer airlineId = ctx.queryParamAsClass("airlineId", Integer.class).getOrDefault(null);

        if (airlineId == null) {
            return Map.of("error", "Parameter 'airlineId' is required");
        }

        var airline = airlineRepo.findById(airlineId);
        if (airline == null) {
            return Map.of("error", "Airline not found");
        }

        var coverage = routeRepo.getAirlineCoverage(airlineId);

        return Map.of(
            "airline", airline,
            "coverage", coverage
        );
    }
}