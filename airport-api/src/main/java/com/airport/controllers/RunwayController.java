package com.airport.controllers;

import com.airport.services.RunwayService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public class RunwayController {
    private static final Logger log = LoggerFactory.getLogger(RunwayController.class);
    private static final RunwayService service = new RunwayService();

    /**
     * GET /api/runways/airport/{ident}
     * Pistes d'un aéroport spécifique
     */
    public static void getAirportRunways(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            var runways = service.getAirportRunways(ident);
            ctx.json(runways);

        } catch (RuntimeException e) {
            log.error("Error fetching airport runways", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(java.util.Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
            }
        } catch (Exception e) {
            log.error("Error fetching airport runways", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/runways/by-length?min=3000&limit=100
     * Pistes par longueur minimale
     */
    public static void getRunwaysByMinLength(Context ctx) {
        try {
            Integer minLength = ctx.queryParamAsClass("min", Integer.class).getOrDefault(null);

            if (minLength == null) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameter 'min' is required (minimum runway length in feet)"
                ));
                return;
            }

            if (minLength < 0) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameter 'min' must be positive"
                ));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

            var runways = service.getRunwaysByMinLength(minLength, limit);
            ctx.json(runways);

        } catch (Exception e) {
            log.error("Error fetching runways by min length", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/runways/by-surface?surface=ASP&limit=100
     * Pistes par type de surface (ASP=asphalte, CON=béton, GRS=herbe, etc.)
     */
    public static void getRunwaysBySurface(Context ctx) {
        try {
            String surface = ctx.queryParam("surface");

            if (surface == null || surface.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of(
                    "error", "Parameter 'surface' is required (ASP, CON, GRS, etc.)"
                ));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);

            var runways = service.getRunwaysBySurface(surface, limit);
            ctx.json(runways);

        } catch (Exception e) {
            log.error("Error fetching runways by surface", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/runways/statistics
     * Statistiques globales des pistes
     */
    public static void getRunwayStatistics(Context ctx) {
        try {
            var stats = service.getRunwayStatistics();
            ctx.json(stats);

        } catch (Exception e) {
            log.error("Error fetching runway statistics", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    /**
     * GET /api/runways/{id}
     * Détails d'une piste par ID
     */    
    public static void getRunwayById(Context ctx){
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            var runway = service.getById(id);
            ctx.json(runway);
        } catch (RuntimeException e) {
            log.error("Error fetching runway by ID", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(java.util.Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
            }
        } catch (Exception e) {
            log.error("Error fetching runway by ID", e);
            ctx.status(404).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}