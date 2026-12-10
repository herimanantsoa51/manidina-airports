package com.airport;

import com.airport.controllers.*;
import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;
import io.javalin.plugin.bundled.CorsPluginConfig;
import io.javalin.json.JavalinJackson;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import static io.javalin.apibuilder.ApiBuilder.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.fasterxml.jackson.databind.SerializationFeature;

public class App {
    private static final Logger log = LoggerFactory.getLogger(App.class);

    public static void main(String[] args) {
        // CONFIG JACKSON
        ObjectMapper objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());
         objectMapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        objectMapper.disable(SerializationFeature.WRITE_DATE_TIMESTAMPS_AS_NANOSECONDS);
        // CREATE APP
        Javalin app = Javalin.create(config -> {
            config.jsonMapper(new JavalinJackson(objectMapper));
            String staticDir = System.getenv().getOrDefault("STATIC_DIR", "/app/public");
            if (Files.isDirectory(Path.of(staticDir))) {
                config.staticFiles.add(staticFiles -> {
                    staticFiles.hostedPath = "/";
                    staticFiles.directory = staticDir;
                    staticFiles.location = Location.EXTERNAL;
                });
            }
            String tilesDir = System.getenv("TILES_DIR");
            if (tilesDir != null && Files.isDirectory(Path.of(tilesDir))) {
                config.staticFiles.add(staticFiles -> {
                    staticFiles.hostedPath = "/tiles";
                    staticFiles.directory = tilesDir;
                    staticFiles.location = Location.EXTERNAL;
                });
            }
            config.http.defaultContentType = "text/html";
            config.plugins.enableCors(cors -> cors.add(CorsPluginConfig::anyHost));
        });

        // MIDDLEWARES
        app.before(ctx -> log.info("→ {} {}", ctx.method(), ctx.path()));
        app.after(ctx -> ctx.header("Server", "Aviation-API"));

        // ERROR HANDLERS
        app.exception(Exception.class, (e, ctx) -> {
            log.error("Error: ", e);
            String errorMessage = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            ctx.status(500).json(java.util.Map.of("error", errorMessage));
        });
        app.routes(() -> {
            path("api", () -> {
                
                // COUNTRIES
                path("countries", () -> {
                    get(CountryController::getCountries);
                    get("{code}", CountryController::getCountryDetails);
                });

                // REGIONS
                path("regions", () -> {
                    get(RegionController::getRegions);
                    get("{code}", RegionController::getRegionDetails);
                });

                // AIRPORTS - AVEC RECHERCHE
                path("airports", () -> {
                    get(AirportController::getAirports);  // Support des filtres avancés
                    get("search", AirportController::searchAirports);
                    get("map-data", AirportController::getMapData);
                    get("tiles/{z}/{x}/{y}", AirportController::getAirportsByTile);
                    
                    get("{ident}", AirportController::getAirportByIdent);
                    path("{ident}", () -> {
                        get("routes", AirportController::getAirportRoutes);
                        get("runways", AirportController::getAirportRunways);
                        get("frequencies", AirportController::getAirportFrequencies);
                        get("nearby", AirportController::getNearbyAirports);
                        get("navaids", AirportController::getNearbyNavaids);
                        get("comments", AirportCommentController::getAirportComments);
                    });
                });

                // AIRLINES - AVEC RECHERCHE
                path("airlines", () -> {
                    get(AirlineController::getAirlines);  // Support des filtres
                    get("search", AirlineController::searchAirlines);
                    get("{id}", AirlineController::getAirlineById);
                    path("{id}", () -> {
                        get("routes", AirlineController::getAirlineRoutes);
                        get("destinations", AirlineController::getAirlineDestinations);
                    });
                });

                // ROUTES - AVEC RECHERCHE AVANCÉE
                path("routes", () -> {
                    get(RouteController::getRoutesSearch);  // NOUVEAU: Support tous les filtres
                    get("search", RouteController::searchRoutes);
                    get("between", RouteController::getRoutesBetween);
                    get("shortest-path", RouteController::getShortestPath);
                    get("destinations/{ident}", RouteController::getGroupedDestinations);
                    get("details/{source}/{destination}", RouteController::getRouteDetails);
                });

                // NAVAIDS - AVEC RECHERCHE AVANCÉE
                path("navaids", () -> {
                    get(NavaidController::getNavaids);  // NOUVEAU: Support tous les filtres
                    get("map-data", NavaidController::getMapData);
                    get("clustered", NavaidController::getClustered);
                    get("search", NavaidController::searchNavaids);
                    get("types", NavaidController::getNavaidTypes);
                    get("stats", NavaidController::getNavaidStats);
                    get("{id}", NavaidController::getNavaidById);
                   
                });

                // WAYPOINTS
                path("waypoints", () -> {
                    get(WaypointController::getWaypoints);
                    get("map-data", WaypointController::getMapData);
                    get("clustered", WaypointController::getClustered);
                    get("search", WaypointController::searchWaypoints);
                    get("nearby", WaypointController::getNearbyWaypoints);
                    get("statistics", WaypointController::getWaypointStatistics);
                    get("{id}", WaypointController::getWaypointById);
                    path("country/{code}", () -> {
                        get(WaypointController::getWaypointsByCountry);
                    });
                });

                // AIRCRAFT
                path("aircraft", () -> {
                    get(AircraftController::getAircraft);
                    get("search", AircraftController::searchAircraft);
                    get("{id}", AircraftController::getAircraftById);
                    path("route/{routeId}", () -> {
                        get(AircraftController::getAircraftByRoute);
                    });
                });

                // RUNWAYS - AVEC RECHERCHE AVANCÉE
                path("runways", () -> {
                    get(RunwayController::searchRunways);  // NOUVEAU
                    get("airport/{ident}", RunwayController::getAirportRunways);
                    get("by-length", RunwayController::getRunwaysByMinLength);
                    get("by-surface", RunwayController::getRunwaysBySurface);
                    get("statistics", RunwayController::getRunwayStatistics);
                    get("search", RunwayController::searchRunways);
                    get("surfaces", RunwayController::getSurfaces);
                    get("{id}", RunwayController::getRunwayById);
                   
                });

                // FREQUENCIES - AVEC RECHERCHE AVANCÉE
                path("frequencies", () -> {
                    get(FrequencyController::searchFrequencies);  // NOUVEAU
                    get("airport/{ident}", FrequencyController::getAirportFrequencies);
                    get("type/{type}", FrequencyController::getFrequenciesByType);
                    get("range", FrequencyController::getFrequenciesByRange);
                    get("distribution", FrequencyController::getTypeDistribution);
                    get("search", FrequencyController::searchFrequencies);
                    get("types", FrequencyController::getFrequencyTypes);
                    get("stats", FrequencyController::getFrequencyStats);
                    get("{id}", FrequencyController::getFrequencyById);
                });
                
              
                

                // COMMENTS
                path("comments", () -> {
                    get("recent", AirportCommentController::getRecentComments);
                    get("search", AirportCommentController::searchComments);
                    get("statistics", AirportCommentController::getCommentStatistics);
                    get("top-contributors", AirportCommentController::getTopContributors);
                    path("user/{nickname}", () -> {
                        get(AirportCommentController::getUserComments);
                    });
                });

                // STATISTICS AND DASHBOARD
                path("statistics", () -> {
                    get("overview", StatisticsController::getOverview);
                    get("dashboard", StatisticsController::getDashboard);
                    get("countries", StatisticsController::getCountries);
                    get("continents", StatisticsController::getContinents);
                    get("airlines", StatisticsController::getAirlines);
                    get("top-airports", StatisticsController::getTopAirports);
                    get("top-routes", StatisticsController::getTopRoutes);
                    get("connectivity", StatisticsController::getConnectivity);
                });

                // LIVE AVIATION WEATHER
                path("weather", () -> {
                    get("hubs", WeatherController::getHubWeather);
                });

                // LIVE ADS-B TRAFFIC, NO API KEY
                path("traffic", () -> {
                    get("hubs", LiveTrafficController::getHubTraffic);
                });

                // HEALTH CHECK
                get("health", ctx -> ctx.json(Map.of(
                    "status", "ok",
                    "timestamp", java.time.Instant.now()
                )));
            });
        });

        // React Router fallback for direct links, without masking API errors.
        app.error(404, ctx -> {
            String staticDir = System.getenv().getOrDefault("STATIC_DIR", "/app/public");
            Path index = Path.of(staticDir, "index.html");
            if (!ctx.path().startsWith("/api/") && Files.isRegularFile(index)) {
                ctx.status(200).contentType("text/html").result(Files.readString(index));
            } else {
                ctx.status(404).json(Map.of("error", "Not found"));
            }
        });

        // START SERVER
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "7070"));
        app.start(port);
        log.info("Manidina Airport running on port {}", port);
        log.info("📊 Available endpoints:");
        log.info("   - Countries:    /api/countries");
        log.info("   - Regions:      /api/regions");
        log.info("   - Airports:     /api/airports");
        log.info("   - Airlines:     /api/airlines");
        log.info("   - Routes:       /api/routes");
        log.info("   - Navaids:      /api/navaids");
        log.info("   - Waypoints:    /api/waypoints");
        log.info("   - Aircraft:     /api/aircraft");
        log.info("   - Runways:      /api/runways");
        log.info("   - Frequencies:  /api/frequencies");
        log.info("   - Comments:     /api/comments");
    }
}