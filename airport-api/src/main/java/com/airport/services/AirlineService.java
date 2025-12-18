package com.airport.services;

import com.airport.models.*;
import com.airport.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

// ============= AIRLINE SERVICE =============
public class AirlineService {
    private static final Logger log = LoggerFactory.getLogger(AirlineService.class);
    private final AirlineRepository repository = new AirlineRepository();
    private final RouteRepository routeRepository = new RouteRepository();

    /**
     * Récupère les compagnies avec filtres
     */
    public Map<String, Object> getAirlines(Boolean active, String country,
                                           String sortBy, int limit, int offset) {
        log.info("Fetching airlines - active:{}, country:{}", active, country);

        var airlines = repository.findAirlines(active, country, sortBy, limit, offset);
        int total = repository.countAirlines(active, country);

        Map<String, Object> response = new HashMap<>();
        response.put("data", airlines);
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        response.put("hasMore", (offset + limit) < total);

        return response;
    }

    /**
     * Recherche textuelle de compagnies
     */
    public Map<String, Object> searchAirlines(String query, int limit) {
        log.info("Searching airlines with query: {}", query);

        var airlines = repository.searchAirlines(query, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", airlines);
        response.put("count", airlines.size());

        return response;
    }

    /**
     * Détails complets d'une compagnie avec routes, aircraft et statistiques
     */
    public Map<String, Object> getAirlineById(Integer id) {
        log.info("Fetching complete airline details for id: {}", id);
        
        Airline airline = repository.findById(id);
        if (airline == null) {
            return null;
        }

        // Récupérer les routes de la compagnie
        var routesData = routeRepository.findByAirlineWithDetails(id, 500);
        
        // Récupérer les types d'avions utilisés
        var aircraftData = routeRepository.findAircraftByAirline(id);
        
        // Récupérer les statistiques
        var stats = routeRepository.getAirlineStatistics(id);
        
        // Récupérer les top destinations
        var topDestinations = routeRepository.getTopDestinations(id, 10);

        // Construire l'objet airline avec le nom du pays
        Map<String, Object> airlineInfo = new LinkedHashMap<>();
        airlineInfo.put("id", airline.getId());
        airlineInfo.put("name", airline.getName());
        airlineInfo.put("alias", airline.getAlias());
        airlineInfo.put("iataCode", airline.getIataCode());
        airlineInfo.put("icaoCode", airline.getIcaoCode());
        airlineInfo.put("callsign", airline.getCallsign());
        airlineInfo.put("country", airline.getCountry());
        airlineInfo.put("countryName", getCountryName(airline.getCountry()));
        airlineInfo.put("active", airline.getActive());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("airline", airlineInfo);
        response.put("routes", routesData);
        response.put("aircraft", aircraftData);
        response.put("statistics", stats);
        response.put("topDestinations", topDestinations);

        return response;
    }

    /**
     * Routes d'une compagnie
     */
    public Map<String, Object> getAirlineRoutes(Integer id, int limit) {
        log.info("Fetching routes for airline: {}", id);

        var airline = repository.findById(id);
        if (airline == null) {
            throw new RuntimeException("Airline not found: " + id);
        }

        var routes = routeRepository.findByAirline(id, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("airline", Map.of(
            "id", airline.getId(),
            "name", airline.getName(),
            "iataCode", airline.getIataCode(),
            "icaoCode", airline.getIcaoCode()
        ));
        response.put("routes", routes);
        response.put("count", routes.size());

        return response;
    }

    /**
     * Aéroports desservis par une compagnie
     */
    public Map<String, Object> getAirlineDestinations(Integer id) {
        log.info("Fetching destinations for airline: {}", id);

        var airline = repository.findById(id);
        if (airline == null) {
            throw new RuntimeException("Airline not found: " + id);
        }

        var destinations = routeRepository.findAirlineDestinations(id);

        Map<String, Object> response = new HashMap<>();
        response.put("airline", Map.of(
            "id", airline.getId(),
            "name", airline.getName(),
            "iataCode", airline.getIataCode()
        ));
        response.put("destinations", destinations);
        response.put("count", destinations.size());

        return response;
    }

    /**
     * Récupère le nom du pays à partir du code ISO
     */
    private String getCountryName(String countryCode) {
        if (countryCode == null || countryCode.isBlank()) {
            return null;
        }
        try {
            Locale locale = new Locale("", countryCode);
            return locale.getDisplayCountry(Locale.ENGLISH);
        } catch (Exception e) {
            return countryCode;
        }
    }
}
