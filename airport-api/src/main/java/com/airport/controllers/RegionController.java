package com.airport.controllers;

import com.airport.services.RegionService;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.Map;


public class RegionController {
    private static final Logger log = LoggerFactory.getLogger(RegionController.class);
    private static final RegionService service = new RegionService();

    /**
     * GET /api/regions?country=FR&continent=EU
     */
    public static void getRegions(Context ctx) {
        try {
            String country = ctx.queryParam("country");
            String continent = ctx.queryParam("continent");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(200);
            
            var regions = service.getRegions(country, continent, limit);
            ctx.json(regions);
        } catch (Exception e) {
            log.error("Error fetching regions", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/regions/{code}
     */
    public static void getRegionByCode(Context ctx) {
        try {
            String code = ctx.pathParam("code");
            var region = service.getRegionByCode(code);
            
            if (region == null) {
                ctx.status(404).json(java.util.Map.of("error", "Region not found"));
                return;
            }
            ctx.json(region);
        } catch (Exception e) {
            log.error("Error fetching region", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
    public static void getRegionDetails(Context ctx) {
        try {
            String code = ctx.pathParam("code");
            var details = service.getRegionDetails(code);
            ctx.json(details);
        } catch (RuntimeException e) {
            log.error("Error fetching region details", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        }
    }
    
}