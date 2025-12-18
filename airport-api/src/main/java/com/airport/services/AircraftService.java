package com.airport.services;
import com.airport.models.AircraftDetailsResponse;
import com.airport.repositories.AircraftRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.HashMap;
import java.util.Map;

public class AircraftService {
    private static final Logger log = LoggerFactory.getLogger(AircraftService.class);
    private final AircraftRepository repository = new AircraftRepository();

    public Map<String, Object> getAircraft(int limit, int offset) {
        log.info("Fetching aircraft list");
        var aircraft = repository.findAircraft(limit, offset);
        int total = repository.countAircraft();

        Map<String, Object> response = new HashMap<>();
        response.put("data", aircraft);
        response.put("total", total);
        response.put("limit", limit);
        response.put("offset", offset);
        response.put("hasMore", (offset + limit) < total);
        return response;
    }

    public Map<String, Object> searchAircraft(String query, int limit) {
        log.info("Searching aircraft with query: {}", query);
        var aircraft = repository.searchAircraft(query, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", aircraft);
        response.put("count", aircraft.size());
        return response;
    }

    public AircraftDetailsResponse getAircraftById(Integer id) {
        log.info("Fetching aircraft details for id: {}", id);
        return repository.findDetailsById(id);
    }

    public Map<String, Object> getAircraftByRoute(Integer routeId) {
        log.info("Fetching aircraft for route: {}", routeId);
        var aircraft = repository.findByRoute(routeId);

        Map<String, Object> response = new HashMap<>();
        response.put("routeId", routeId);
        response.put("aircraft", aircraft);
        response.put("count", aircraft.size());
        return response;
    }
}
