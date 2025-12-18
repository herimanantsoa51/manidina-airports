package com.airport.services;

import com.airport.repositories.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;


public class AirportCommentService {
    private static final Logger log = LoggerFactory.getLogger(AirportCommentService.class);
    private final AirportCommentRepository repository = new AirportCommentRepository();
    private final AirportRepository airportRepository = new AirportRepository();

    /**
     * Commentaires d'un aéroport
     */
    public Map<String, Object> getAirportComments(String airportIdent, int limit) {
        log.info("Fetching comments for airport: {}", airportIdent);

        var airport = airportRepository.findByIdent(airportIdent);
        if (airport == null) {
            throw new RuntimeException("Airport not found: " + airportIdent);
        }

        var comments = repository.findByAirport(airportIdent, limit);
        int count = repository.countByAirport(airportIdent);

        Map<String, Object> response = new HashMap<>();
        response.put("airport", Map.of(
            "ident", airport.getIdent(),
            "name", airport.getName(),
            "iataCode", airport.getIataCode()
        ));
        response.put("comments", comments);
        response.put("totalComments", count);
        response.put("displayed", comments.size());

        return response;
    }

    /**
     * Commentaires récents
     */
    public Map<String, Object> getRecentComments(int limit) {
        log.info("Fetching recent comments (limit: {})", limit);

        var comments = repository.findRecent(limit);

        Map<String, Object> response = new HashMap<>();
        response.put("comments", comments);
        response.put("count", comments.size());

        return response;
    }

    /**
     * Recherche dans les commentaires
     */
    public Map<String, Object> searchComments(String query, int limit) {
        log.info("Searching comments with query: {}", query);

        var comments = repository.searchComments(query, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("results", comments);
        response.put("count", comments.size());

        return response;
    }

    /**
     * Commentaires d'un utilisateur
     */
    public Map<String, Object> getUserComments(String nickname, int limit) {
        log.info("Fetching comments for user: {}", nickname);

        var comments = repository.findByUser(nickname, limit);

        Map<String, Object> response = new HashMap<>();
        response.put("nickname", nickname);
        response.put("comments", comments);
        response.put("count", comments.size());

        return response;
    }

    /**
     * Statistiques des commentaires
     */
    public Map<String, Object> getCommentStatistics() {
        log.info("Fetching comment statistics");

        var stats = repository.getCommentStats();
        var topContributors = repository.getTopContributors(10);

        Map<String, Object> response = new HashMap<>();
        response.put("overview", stats);
        response.put("topContributors", topContributors);

        return response;
    }

    /**
     * Top contributeurs
     */
    public List<Map<String, Object>> getTopContributors(int limit) {
        log.info("Fetching top contributors (limit: {})", limit);
        return repository.getTopContributors(limit);
    }
}