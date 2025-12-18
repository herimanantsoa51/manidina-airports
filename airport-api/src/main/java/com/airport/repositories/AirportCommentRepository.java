package com.airport.repositories;

import com.airport.config.DatabaseConfig;
import com.airport.models.AirportComment;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class AirportCommentRepository {
    private static final Logger log = LoggerFactory.getLogger(AirportCommentRepository.class);

    /**
     * Commentaires d'un aéroport
     */
    public List<AirportComment> findByAirport(String airportIdent, int limit) {
        String sql = 
            "SELECT id, thread_ref, airport_ref, airport_ident, date, " +
            "member_nickname, subject, body, created_at " +
            "FROM airport_comments " +
            "WHERE airport_ident = ? " +
            "ORDER BY date DESC " +
            "LIMIT ?";

        List<AirportComment> comments = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, airportIdent);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                comments.add(mapComment(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding comments for airport", e);
            throw new RuntimeException(e);
        }

        return comments;
    }

    /**
     * Commentaires récents
     */
    public List<AirportComment> findRecent(int limit) {
        String sql = 
            "SELECT c.id, c.thread_ref, c.airport_ref, c.airport_ident, c.date, " +
            "c.member_nickname, c.subject, c.body, c.created_at, " +
            "a.name as airport_name, a.municipality " +
            "FROM airport_comments c " +
            "JOIN airports a ON a.ident = c.airport_ident " +
            "ORDER BY c.date DESC " +
            "LIMIT ?";

        List<AirportComment> comments = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                comments.add(mapComment(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding recent comments", e);
            throw new RuntimeException(e);
        }

        return comments;
    }

    /**
     * Recherche dans les commentaires
     */
    public List<AirportComment> searchComments(String query, int limit) {
        String sql = 
            "SELECT c.id, c.thread_ref, c.airport_ref, c.airport_ident, c.date, " +
            "c.member_nickname, c.subject, c.body, c.created_at, " +
            "a.name as airport_name " +
            "FROM airport_comments c " +
            "JOIN airports a ON a.ident = c.airport_ident " +
            "WHERE LOWER(c.subject) LIKE LOWER(?) " +
            "   OR LOWER(c.body) LIKE LOWER(?) " +
            "   OR LOWER(a.name) LIKE LOWER(?) " +
            "ORDER BY c.date DESC " +
            "LIMIT ?";

        List<AirportComment> comments = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            String likeQuery = "%" + query + "%";
            stmt.setString(1, likeQuery);
            stmt.setString(2, likeQuery);
            stmt.setString(3, likeQuery);
            stmt.setInt(4, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                comments.add(mapComment(rs));
            }

        } catch (SQLException e) {
            log.error("Error searching comments", e);
            throw new RuntimeException(e);
        }

        return comments;
    }

    /**
     * Commentaires par utilisateur
     */
    public List<AirportComment> findByUser(String nickname, int limit) {
        String sql = 
            "SELECT c.id, c.thread_ref, c.airport_ref, c.airport_ident, c.date, " +
            "c.member_nickname, c.subject, c.body, c.created_at, " +
            "a.name as airport_name " +
            "FROM airport_comments c " +
            "JOIN airports a ON a.ident = c.airport_ident " +
            "WHERE LOWER(c.member_nickname) = LOWER(?) " +
            "ORDER BY c.date DESC " +
            "LIMIT ?";

        List<AirportComment> comments = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, nickname);
            stmt.setInt(2, limit);

            ResultSet rs = stmt.executeQuery();
            while (rs.next()) {
                comments.add(mapComment(rs));
            }

        } catch (SQLException e) {
            log.error("Error finding comments by user", e);
            throw new RuntimeException(e);
        }

        return comments;
    }

    /**
     * Compte les commentaires d'un aéroport
     */
    public int countByAirport(String airportIdent) {
        String sql = "SELECT COUNT(*) FROM airport_comments WHERE airport_ident = ?";

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, airportIdent);
            ResultSet rs = stmt.executeQuery();

            if (rs.next()) {
                return rs.getInt(1);
            }

        } catch (SQLException e) {
            log.error("Error counting comments", e);
            throw new RuntimeException(e);
        }

        return 0;
    }

    /**
     * Statistiques des commentaires
     */
    public Map<String, Object> getCommentStats() {
        String sql = 
            "SELECT " +
            "  COUNT(*) as total_comments, " +
            "  COUNT(DISTINCT airport_ident) as airports_with_comments, " +
            "  COUNT(DISTINCT member_nickname) as unique_contributors, " +
            "  MAX(date) as latest_comment_date " +
            "FROM airport_comments";

        try (Connection conn = DatabaseConfig.getConnection();
             Statement stmt = conn.createStatement();
             ResultSet rs = stmt.executeQuery(sql)) {

            if (rs.next()) {
                Map<String, Object> stats = new HashMap<>();
                stats.put("totalComments", rs.getInt("total_comments"));
                stats.put("airportsWithComments", rs.getInt("airports_with_comments"));
                stats.put("uniqueContributors", rs.getInt("unique_contributors"));
                
                // CORRECTION: Conversion Timestamp -> Instant
                Timestamp ts = rs.getTimestamp("latest_comment_date");
                if (ts != null) {
                    stats.put("latestCommentDate", ts.toInstant());
                }
                
                return stats;
            }

        } catch (SQLException e) {
            log.error("Error fetching comment stats", e);
            throw new RuntimeException(e);
        }

        return new HashMap<>();
    }

    /**
     * Top contributeurs
     */
    public List<Map<String, Object>> getTopContributors(int limit) {
        String sql = 
            "SELECT member_nickname, COUNT(*) as comment_count, " +
            "MAX(date) as last_comment_date " +
            "FROM airport_comments " +
            "WHERE member_nickname IS NOT NULL " +
            "GROUP BY member_nickname " +
            "ORDER BY comment_count DESC " +
            "LIMIT ?";

        List<Map<String, Object>> results = new ArrayList<>();

        try (Connection conn = DatabaseConfig.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setInt(1, limit);
            ResultSet rs = stmt.executeQuery();

            while (rs.next()) {
                Map<String, Object> contributor = new HashMap<>();
                contributor.put("nickname", rs.getString("member_nickname"));
                contributor.put("commentCount", rs.getInt("comment_count"));
                
                // CORRECTION: Conversion Timestamp -> Instant
                Timestamp ts = rs.getTimestamp("last_comment_date");
                if (ts != null) {
                    contributor.put("lastCommentDate", ts.toInstant());
                }
                
                results.add(contributor);
            }

        } catch (SQLException e) {
            log.error("Error fetching top contributors", e);
            throw new RuntimeException(e);
        }

        return results;
    }

    /**
     * Mapping ResultSet -> AirportComment
     * MÉTHODE CORRIGÉE POUR GÉRER LES CONVERSIONS DE DATES
     */
    private AirportComment mapComment(ResultSet rs) throws SQLException {
        AirportComment comment = new AirportComment();
        comment.setId(rs.getInt("id"));
        comment.setThreadRef((Integer) rs.getObject("thread_ref"));
        comment.setAirportRef((Integer) rs.getObject("airport_ref"));
        comment.setAirportIdent(rs.getString("airport_ident"));
        
        // CORRECTION: Conversion sécurisée Timestamp -> Instant
        Timestamp dateTs = rs.getTimestamp("date");
        if (dateTs != null) {
            comment.setDate(dateTs.toInstant());
        }
        
        comment.setMemberNickname(rs.getString("member_nickname"));
        comment.setSubject(rs.getString("subject"));
        comment.setBody(rs.getString("body"));
        
        // CORRECTION: Conversion sécurisée Timestamp -> Instant
        Timestamp createdTs = rs.getTimestamp("created_at");
        if (createdTs != null) {
            comment.setCreatedAt(createdTs.toInstant());
        }
        
        return comment;
    }
}