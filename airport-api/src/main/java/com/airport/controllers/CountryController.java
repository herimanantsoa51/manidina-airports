package com.airport.controllers;
import java.util.Map;
import java.util.logging.Logger;
import java.util.logging.Level;
import com.airport.repositories.RegionRepository;
import com.airport.services.CountryService;
import io.javalin.http.Context;
public class CountryController {

    private static final CountryService service = new CountryService();
    private static final Logger log = Logger.getLogger(CountryController.class.getName());
    

    /**
     * GET /api/countries
     * Filtres possibles :
     * ?continent=EU
     * ?sort=name (ou iso, continent, airportCount)
     * ?limit=50
     * ?offset=0
     */
    public static void getCountries(Context ctx) {
        try {
            String continent = ctx.queryParam("continent");
            String sortBy = ctx.queryParam("sort");
            if (sortBy == null || sortBy.isBlank()) {
                sortBy = "name";
            }   // valeur par défaut
            Integer limit = ctx.queryParamAsClass("limit", Integer.class).getOrDefault(100);
            Integer offset = ctx.queryParamAsClass("offset", Integer.class).getOrDefault(0);

            var list = service.getCountries(continent, sortBy, limit, offset);
            ctx.json(list);

        } catch (Exception e) {
            ctx.status(500).json(
                java.util.Map.of("error", e.getMessage())
            );
        }
    }
    public static void getCountryDetails(Context ctx) {
        try {
            String isoCode = ctx.pathParam("code");
            var details = service.getCountryDetails(isoCode);
            ctx.json(details);
        } catch (RuntimeException e) {
            log.log(Level.SEVERE, "Error fetching country details", e);
            if (e.getMessage().contains("not found")) {
                ctx.status(404).json(Map.of("error", e.getMessage()));
            } else {
                ctx.status(500).json(Map.of("error", e.getMessage()));
            }
        }
    }

    // CountryController.java
        public static void getRegionsByCountry(Context ctx) {
            RegionRepository regionRepository = new RegionRepository();
            String countryCode = ctx.pathParam("code");
            var regions = regionRepository.findByCountry(countryCode);
            ctx.json(Map.of("regions", regions));
        }
}

