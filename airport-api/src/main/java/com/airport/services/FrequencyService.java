package com.airport.services;

import com.airport.models.AirportFrequency;
import com.airport.repositories.FrequencyRepository;
import com.airport.repositories.AirportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.HashMap;
import java.util.Map;

public class FrequencyService {
    private static final Logger log = LoggerFactory.getLogger(FrequencyService.class);
    private final FrequencyRepository repository = new FrequencyRepository();
    private final AirportRepository airportRepository = new AirportRepository();

    /**
     * Fréquences d'un aéroport
     */
    public Map<String, Object> getAirportFrequencies(String airportIdent) {
        log.info("Fetching frequencies for airport: {}", airportIdent);

        var airport = airportRepository.findByIdent(airportIdent);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + airportIdent);
        }

        var frequencies = repository.findByAirport(airportIdent);
        int count = repository.countByAirport(airportIdent);

        // Grouper par type
        Map<String, Long> byType = new HashMap<>();
        frequencies.forEach(freq -> {
            String type = freq.getType();
            byType.put(type, byType.getOrDefault(type, 0L) + 1);
        });

        Map<String, Object> response = new HashMap<>();
        response.put("airport", Map.of(
            "ident", airport.getIdent(),
            "name", airport.getName(),
            "iataCode", airport.getIataCode()
        ));
        response.put("frequencies", frequencies);
        response.put("statistics", Map.of(
            "total", count,
            "displayed", frequencies.size(),
            "byType", byType
        ));

        return response;
    }

    /**
     * Fréquences par type
     */
    public Map<String, Object> getFrequenciesByType(String type, int limit) {
        log.info("Fetching frequencies by type: {}", type);

        var frequencies = repository.findByType(type, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("type", type);
        response.put("frequencies", frequencies);
        response.put("count", frequencies.size());

        return response;
    }

    /**
     * Fréquences dans une gamme
     */
    public Map<String, Object> getFrequenciesByRange(double minMhz, double maxMhz, int limit) {
        log.info("Fetching frequencies between {} and {} MHz", minMhz, maxMhz);

        var frequencies = repository.findByFrequencyRange(minMhz, maxMhz, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("range", Map.of(
            "minMhz", minMhz,
            "maxMhz", maxMhz
        ));
        response.put("frequencies", frequencies);
        response.put("count", frequencies.size());

        return response;
    }

    /**
     * Distribution des types de fréquences
     */
    public Map<String, Object> getTypeDistribution() {
        log.info("Fetching frequency type distribution");

        var distribution = repository.getTypeDistribution();

        Map<String, Object> response = new HashMap<>();
        response.put("distribution", distribution);
        response.put("totalTypes", distribution.size());

        return response;
    }
}