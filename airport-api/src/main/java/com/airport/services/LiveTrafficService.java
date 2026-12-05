package com.airport.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class LiveTrafficService {
    private static final Logger log = LoggerFactory.getLogger(LiveTrafficService.class);
    private static final ObjectMapper mapper = new ObjectMapper();
    private static final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .build();

    private record Area(String code, String label, double latitude, double longitude) {}

    private static final List<Area> AREAS = List.of(
        new Area("TNR", "Antananarivo area", -18.9, 47.5),
        new Area("DOH", "Doha area", 25.27, 51.61),
        new Area("CDG", "Paris area", 49.01, 2.55),
        new Area("JNB", "Johannesburg area", -26.14, 28.24)
    );

    private static volatile Map<String, Object> cached;
    private static volatile long cachedAt;

    public Map<String, Object> getHubTraffic() {
        long now = System.currentTimeMillis();
        if (cached != null && now - cachedAt < 2 * 60 * 1000L) {
            return cached;
        }
        synchronized (LiveTrafficService.class) {
            now = System.currentTimeMillis();
            if (cached != null && now - cachedAt < 2 * 60 * 1000L) {
                return cached;
            }
            List<Map<String, Object>> areas = new ArrayList<>();
            int totalAircraft = 0;
            for (Area area : AREAS) {
                Map<String, Object> result = fetchArea(area);
                areas.add(result);
                Object total = result.get("total");
                if (total instanceof Number number) {
                    totalAircraft += number.intValue();
                }
            }
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("source", "adsb.lol");
            response.put("sourceUrl", "https://adsb.lol/");
            response.put("license", "Open Database License (ODbL), attribution required");
            response.put("radiusNm", 250);
            response.put("totalAircraft", totalAircraft);
            response.put("updatedAt", Instant.now().toString());
            response.put("areas", areas);
            cached = response;
            cachedAt = now;
            return response;
        }
    }

    private Map<String, Object> fetchArea(Area area) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("code", area.code());
        result.put("label", area.label());
        try {
            URI uri = URI.create("https://api.adsb.lol/v2/point/" + area.latitude() + "/" + area.longitude() + "/250");
            HttpRequest request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(10))
                .header("Accept", "application/json")
                .header("User-Agent", "Manidina-Aviation/1.0")
                .GET()
                .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new IllegalStateException("adsb.lol returned " + response.statusCode());
            }
            JsonNode root = mapper.readTree(response.body());
            JsonNode aircraft = root.path("ac");
            List<Map<String, Object>> flights = new ArrayList<>();
            if (aircraft.isArray()) {
                for (JsonNode item : aircraft) {
                    Map<String, Object> flight = new LinkedHashMap<>();
                    flight.put("callsign", textOrNull(item, "flight") == null ? null : textOrNull(item, "flight").trim());
                    flight.put("registration", textOrNull(item, "r"));
                    flight.put("aircraftType", textOrNull(item, "t"));
                    flight.put("altitudeFt", numberOrNull(item, "alt_baro"));
                    flight.put("groundSpeedKt", numberOrNull(item, "gs"));
                    flight.put("track", numberOrNull(item, "track"));
                    flight.put("latitude", numberOrNull(item, "lat"));
                    flight.put("longitude", numberOrNull(item, "lon"));
                    flight.put("distanceNm", numberOrNull(item, "dst"));
                    flights.add(flight);
                }
            }
            flights.sort(Comparator.comparingDouble(flight -> {
                Object distance = flight.get("distanceNm");
                return distance instanceof Number number ? number.doubleValue() : Double.MAX_VALUE;
            }));
            result.put("total", root.path("total").asInt(flights.size()));
            result.put("flights", flights.stream().limit(6).toList());
        } catch (Exception e) {
            log.warn("Unable to refresh live traffic for {}: {}", area.code(), e.getMessage());
            result.put("total", 0);
            result.put("flights", List.of());
            result.put("error", "Live traffic temporarily unavailable");
        }
        return result;
    }

    private static String textOrNull(JsonNode node, String field) {
        return node.hasNonNull(field) ? node.get(field).asText() : null;
    }

    private static Number numberOrNull(JsonNode node, String field) {
        return node.hasNonNull(field) && node.get(field).isNumber() ? node.get(field).numberValue() : null;
    }
}
