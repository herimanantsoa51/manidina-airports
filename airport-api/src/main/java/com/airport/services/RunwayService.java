package com.airport.services;


import com.airport.models.Runway;
import com.airport.repositories.RunwayRepository;
import com.airport.repositories.AirportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.HashMap;
import java.util.Map;

public class RunwayService {
    private static final Logger log = LoggerFactory.getLogger(RunwayService.class);
    private final RunwayRepository repository = new RunwayRepository();
    private final AirportRepository airportRepository = new AirportRepository();

    /**
     * Pistes d'un aéroport
     */
    public Map<String, Object> getAirportRunways(String airportIdent) {
        log.info("Fetching runways for airport: {}", airportIdent);

        var airport = airportRepository.findByIdent(airportIdent);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + airportIdent);
        }

        var runways = repository.findByAirport(airportIdent);

        // Calcul de statistiques
        int totalLength = runways.stream()
            .filter(r -> r.getLengthFt() != null)
            .mapToInt(Runway::getLengthFt)
            .sum();
        
        long lightedCount = runways.stream()
            .filter(r -> r.getLighted() != null && r.getLighted())
            .count();

        long closedCount = runways.stream()
            .filter(r -> r.getClosed() != null && r.getClosed())
            .count();

        Map<String, Object> response = new HashMap<>();
        response.put("airport", Map.of(
            "ident", airport.getIdent(),
            "name", airport.getName(),
            "iataCode", airport.getIataCode()
        ));
        response.put("runways", runways);
        response.put("statistics", Map.of(
            "count", runways.size(),
            "lighted", lightedCount,
            "closed", closedCount,
            "totalLength", totalLength
        ));

        return response;
    }

    /**
     * Pistes par longueur minimale
     */
    public Map<String, Object> getRunwaysByMinLength(int minLength, int limit) {
        log.info("Fetching runways with min length: {} ft", minLength);

        var runways = repository.findByMinLength(minLength, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("minLength", minLength);
        response.put("runways", runways);
        response.put("count", runways.size());

        return response;
    }

    /**
     * Pistes par type de surface
     */
    public Map<String, Object> getRunwaysBySurface(String surface, int limit) {
        log.info("Fetching runways with surface: {}", surface);

        var runways = repository.findBySurface(surface, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("surface", surface);
        response.put("runways", runways);
        response.put("count", runways.size());

        return response;
    }

    /**
     * Statistiques globales des pistes
     */
    public Map<String, Object> getRunwayStatistics() {
        log.info("Fetching runway statistics");

        var stats = repository.getRunwayStats();

        Map<String, Object> response = new HashMap<>();
        response.put("statistics", stats);

        return response;
    }

    public Map<String, Object> getById(int id) {
        log.info("Fetching runway by ID: {}", id);

        var runway = repository.getById(id);
        var airport = airportRepository.findByIdent(runway.getAirportIdent());
        if (runway == null) {
            throw new RuntimeException("Runway not found with ID: " + id);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("runway", runway);
        Map<String, Object> airportMap = new HashMap<>();
        airportMap.put("ident", airport.getIdent());
        airportMap.put("name", airport.getName());
        airportMap.put("iataCode", airport.getIataCode());        // null OK
        airportMap.put("icaoCode", airport.getIcaoCode());        // null OK
        airportMap.put("municipality", airport.getMunicipality());// null OK
        airportMap.put("country", airport.getIsoCountry());

        response.put("airport", airportMap);


        return response;
    }
}