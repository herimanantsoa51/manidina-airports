package com.airport.controllers;

import com.airport.services.StatisticsService;
import io.javalin.http.Context;

import java.util.Map;

public class StatisticsController {
    private static final StatisticsService service = new StatisticsService();

    public static void getOverview(Context ctx) {
        ctx.json(service.getOverviewStats());
    }

    public static void getDashboard(Context ctx) {
        ctx.json(service.getDashboardStats());
    }

    public static void getCountries(Context ctx) {
        String sortBy = ctx.queryParam("sort");
        int limit = Math.max(1, Math.min(ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10), 50));
        ctx.json(Map.of("data", service.getStatsByCountry(sortBy == null ? "airports" : sortBy, limit)));
    }

    public static void getContinents(Context ctx) {
        ctx.json(Map.of("data", service.getStatsByContinent()));
    }

    public static void getAirlines(Context ctx) {
        int limit = Math.max(1, Math.min(ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10), 50));
        ctx.json(Map.of("data", service.getStatsByAirline(limit)));
    }

    public static void getTopAirports(Context ctx) {
        String metric = ctx.queryParam("metric");
        int limit = Math.max(1, Math.min(ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10), 50));
        ctx.json(Map.of("data", service.getTopAirports(metric == null ? "routes" : metric, limit)));
    }

    public static void getTopRoutes(Context ctx) {
        int limit = Math.max(1, Math.min(ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10), 50));
        ctx.json(Map.of("data", service.getTopRoutes(limit)));
    }

    public static void getConnectivity(Context ctx) {
        ctx.json(service.getConnectivityStats());
    }
}
