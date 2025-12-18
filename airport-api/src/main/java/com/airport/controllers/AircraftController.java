package com.airport.controllers;

import com.airport.models.AircraftDetailsResponse;
import com.airport.services.AircraftService;
import io.javalin.http.Context;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class AircraftController {
    private static final Logger log = LoggerFactory.getLogger(AircraftController.class);
    private static final AircraftService service = new AircraftService();

    public static void getAircraft(Context ctx) {
        try {
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);
            var aircraft = service.getAircraft(limit, offset);
            ctx.json(aircraft);
        } catch (Exception e) {
            log.error("Error fetching aircraft", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /*
     * /aircraft/search?q=boeing
     * 
     */
    public static void searchAircraft(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' is required"));
                return;
            }
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchAircraft(query, limit);
            ctx.json(results);
        } catch (Exception e) {
            log.error("Error searching aircraft", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /*
     * /
     */
     public static void getAircraftById(Context ctx) {
        try {
            Integer id = ctx.pathParamAsClass("id", Integer.class).get();
            AircraftDetailsResponse aircraft = service.getAircraftById(id);
            
            if (aircraft == null) {
                ctx.status(404).json(Map.of("error", "Aircraft not found"));
                return;
            }
            
            ctx.json(aircraft);
        } catch (Exception e) {
            log.error("Error fetching aircraft details", e);
            ctx.status(500).json(Map.of("error", e.getMessage()));
        }
    }

    public static void getAircraftByRoute(Context ctx) {
        try {
            Integer routeId = ctx.pathParamAsClass("routeId", Integer.class).get();
            var aircraft = service.getAircraftByRoute(routeId);
            ctx.json(aircraft);
        } catch (Exception e) {
            log.error("Error fetching aircraft by route", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}