package com.airport.controllers;

import com.airport.services.*;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


public class AirlineController {
    private static final Logger log = LoggerFactory.getLogger(AirlineController.class);
    private static final AirlineService service = new AirlineService();

    /**
     * GET /api/airlines?active=true&country=FR&sort=name&limit=100
     */
    public static void getAirlines(Context ctx) {
        try {
            Boolean active = ctx.queryParamAsClass("active", Boolean.class).getOrDefault(null);
            String country = ctx.queryParam("country");
            String sortBy = ctx.queryParamAsClass("sort", String.class).getOrDefault("name");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var airlines = service.getAirlines(active, country, sortBy, limit, offset);
            ctx.json(airlines);
        } catch (Exception e) {
            log.error("Error fetching airlines", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airlines/search?q=air france
     */
    public static void searchAirlines(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' required"));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchAirlines(query, limit);
            ctx.json(results);
        } catch (Exception e) {
            log.error("Error searching airlines", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airlines/{id}
     */
    public static void getAirlineById(Context ctx) {
        try {
            Integer id = ctx.pathParamAsClass("id", Integer.class).get();
            var airline = service.getAirlineById(id);
            
            if (airline == null) {
                ctx.status(404).json(java.util.Map.of("error", "Airline not found"));
                return;
            }
            
            ctx.json(airline);
        } catch (Exception e) {
            log.error("Error fetching airline", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airlines/{id}/routes
     */
    public static void getAirlineRoutes(Context ctx) {
        try {
            Integer id = ctx.pathParamAsClass("id", Integer.class).get();
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(500);
            
            var routes = service.getAirlineRoutes(id, limit);
            ctx.json(routes);
        } catch (Exception e) {
            log.error("Error fetching airline routes", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/airlines/{id}/destinations
     */
    public static void getAirlineDestinations(Context ctx) {
        try {
            Integer id = ctx.pathParamAsClass("id", Integer.class).get();
            var destinations = service.getAirlineDestinations(id);
            ctx.json(destinations);
        } catch (Exception e) {
            log.error("Error fetching airline destinations", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}