package com.airport.services;

import com.airport.models.Country;
import com.airport.repositories.AirportRepository;
import com.airport.repositories.CountryRepository;
import com.airport.repositories.RegionRepository;
import com.airport.repositories.RouteRepository;

import java.sql.SQLException;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class CountryService {

    private final CountryRepository repository = new CountryRepository();
    private final RegionRepository regionRepository = new RegionRepository();
    private final AirportRepository airportRepository = new AirportRepository();
    private final RouteRepository routeRepository = new RouteRepository();

    public Map<String, Object> getCountries(String continent, String sortBy, int limit, int offset) {
        try {
            var countries = repository.getCountries(continent, sortBy, limit, offset);
            
            Map<String, Object> response = new HashMap<>();
            response.put("data", countries);
            response.put("count", countries.size());
            response.put("limit", limit);
            response.put("offset", offset);
            
            return response;
        } catch (SQLException e) {
            throw new RuntimeException("Failed to fetch countries", e);
        }
    }

    public Map<String, Object> getCountryDetails(String isoCode) {
        try {
            // log.info("Fetching country details for: {}", isoCode);
            
            var country = repository.findByIsoCode(isoCode);
            if (country == null) {
                throw new RuntimeException("Country not found: " + isoCode);
            }

            // Régions du pays
            var regions = regionRepository.findRegions(isoCode, null, 200);
            
            // Aéroports du pays (top 50)
            var airports = airportRepository.findByCountry(isoCode, 50);
            
            // Statistiques
            var stats = repository.getCountryStats(isoCode);
            
            // Top airlines opérant dans le pays
            var topAirlines = repository.getTopAirlinesInCountry(isoCode, 10);
            
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("country", country);
            response.put("regions", regions);
            response.put("airports", airports);
            response.put("statistics", stats);
            response.put("topAirlines", topAirlines);
            
            return response;
        } catch (SQLException e) {
            throw new RuntimeException("Failed to fetch country details for: " + isoCode, e);
        }
    }
    public List<Country> getCountries(String continent, String sortBy, Integer limit, Integer offset) throws SQLException {
        return repository.getCountries(continent, sortBy, limit, offset);
    }
}
