package com.airport.controllers;

import com.airport.services.*;
import io.javalin.http.Context;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;


public class AirportCommentController {
    private static final Logger log = LoggerFactory.getLogger(AirportCommentController.class);
    private static final AirportCommentService service = new AirportCommentService();

    /**
     * GET /api/airports/{ident}/comments
     */
    public static void getAirportComments(Context ctx) {
        try {
            String ident = ctx.pathParam("ident");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);

            var comments = service.getAirportComments(ident, limit);
            ctx.json(comments);

        } catch (RuntimeException e) {
            log.error("Error fetching airport comments", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(java.util.Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
            }
        } catch (Exception e) {
            log.error("Error fetching airport comments", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/comments/recent?limit=20
     */
    public static void getRecentComments(Context ctx) {
        try {
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(20);

            var comments = service.getRecentComments(limit);
            ctx.json(comments);

        } catch (Exception e) {
            log.error("Error fetching recent comments", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/comments/search?q=tower
     */
    public static void searchComments(Context ctx) {
        try {
            String query = ctx.queryParam("q");
            if (query == null || query.trim().isEmpty()) {
                ctx.status(400).json(java.util.Map.of("error", "Query parameter 'q' is required"));
                return;
            }

            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);
            var results = service.searchComments(query, limit);
            ctx.json(results);

        } catch (Exception e) {
            log.error("Error searching comments", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/comments/user/{nickname}
     */
    public static void getUserComments(Context ctx) {
        try {
            String nickname = ctx.pathParam("nickname");
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(50);

            var comments = service.getUserComments(nickname, limit);
            ctx.json(comments);

        } catch (Exception e) {
            log.error("Error fetching user comments", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/comments/statistics
     */
    public static void getCommentStatistics(Context ctx) {
        try {
            var stats = service.getCommentStatistics();
            ctx.json(stats);

        } catch (Exception e) {
            log.error("Error fetching comment statistics", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/comments/top-contributors?limit=10
     */
    public static void getTopContributors(Context ctx) {
        try {
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(10);

            var contributors = service.getTopContributors(limit);
            ctx.json(contributors);

        } catch (Exception e) {
            log.error("Error fetching top contributors", e);
            ctx.status(500).json(java.util.Map.of("error", e.getMessage()));
        }
    }
}