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
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class WeatherService {
    private static final Logger log = LoggerFactory.getLogger(WeatherService.class);
    private static final ObjectMapper mapper = new ObjectMapper();
    private static final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5))
        .build();

    private record Hub(String icao, String iata, String city, String airport) {}

    private static final List<Hub> HUBS = List.of(
        new Hub("FMMI", "TNR", "Antananarivo", "Ivato International"),
        new Hub("OTHH", "DOH", "Doha", "Hamad International"),
        new Hub("LFPG", "CDG", "Paris", "Charles de Gaulle"),
        new Hub("EGLL", "LHR", "London", "Heathrow"),
        new Hub("OMDB", "DXB", "Dubai", "Dubai International"),
        new Hub("KJFK", "JFK", "New York", "John F. Kennedy International")
    );

    private static volatile Map<String, Object> cached;
    private static volatile long cachedAt;

    public Map<String, Object> getHubWeather() {
        long now = System.currentTimeMillis();
        if (cached != null && now - cachedAt < 10 * 60 * 1000L) {
            return cached;
        }
        synchronized (WeatherService.class) {
            now = System.currentTimeMillis();
            if (cached != null && now - cachedAt < 10 * 60 * 1000L) {
                return cached;
            }
            try {
                String ids = String.join(",", HUBS.stream().map(Hub::icao).toList());
                URI uri = URI.create("https://aviationweather.gov/api/data/metar?ids=" + ids + "&format=json");
                HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(10))
                    .header("Accept", "application/json")
                    .header("User-Agent", "Manidina-Aviation/1.0")
                    .GET()
                    .build();
                HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() != 200) {
                    throw new IllegalStateException("Aviation Weather Center returned " + response.statusCode());
                }
                JsonNode root = mapper.readTree(response.body());
                Map<String, JsonNode> tafByIcao = new HashMap<>();
                try {
                    URI tafUri = URI.create("https://aviationweather.gov/api/data/taf?ids=" + ids + "&format=json");
                    HttpRequest tafRequest = HttpRequest.newBuilder(tafUri)
                        .timeout(Duration.ofSeconds(10))
                        .header("Accept", "application/json")
                        .header("User-Agent", "Manidina-Aviation/1.0")
                        .GET()
                        .build();
                    HttpResponse<String> tafResponse = client.send(tafRequest, HttpResponse.BodyHandlers.ofString());
                    if (tafResponse.statusCode() == 200) {
                        JsonNode tafRoot = mapper.readTree(tafResponse.body());
                        if (tafRoot.isArray()) {
                            for (JsonNode item : tafRoot) {
                                tafByIcao.put(item.path("icaoId").asText(), item);
                            }
                        }
                    }
                } catch (Exception tafError) {
                    log.warn("Unable to refresh hub TAF: {}", tafError.getMessage());
                }
                Map<String, JsonNode> byIcao = new HashMap<>();
                if (root.isArray()) {
                    for (JsonNode item : root) {
                        byIcao.put(item.path("icaoId").asText(), item);
                    }
                }
                List<Map<String, Object>> hubs = new ArrayList<>();
                for (Hub hub : HUBS) {
                    JsonNode item = byIcao.get(hub.icao());
                    Map<String, Object> weather = new LinkedHashMap<>();
                    weather.put("icao", hub.icao());
                    weather.put("iata", hub.iata());
                    weather.put("city", hub.city());
                    weather.put("airport", hub.airport());
                    if (item != null) {
                        weather.put("flightCategory", textOrNull(item, "fltCat"));
                        weather.put("temperatureC", numberOrNull(item, "temp"));
                        weather.put("dewpointC", numberOrNull(item, "dewp"));
                        weather.put("windDirection", item.hasNonNull("wdir") ? item.get("wdir").asText() : null);
                        weather.put("windSpeedKt", numberOrNull(item, "wspd"));
                        weather.put("visibility", item.hasNonNull("visib") ? item.get("visib").asText() : null);
                        weather.put("altimeterHpa", numberOrNull(item, "altim"));
                        weather.put("cover", textOrNull(item, "cover"));
                        weather.put("rawMetar", textOrNull(item, "rawOb"));
                        weather.put("reportTime", textOrNull(item, "reportTime"));
                        JsonNode taf = tafByIcao.get(hub.icao());
                        weather.put("rawTaf", taf == null ? null : textOrNull(taf, "rawTAF"));
                    }
                    hubs.add(weather);
                }
                Map<String, Object> result = new LinkedHashMap<>();
                result.put("source", "NOAA Aviation Weather Center");
                result.put("sourceUrl", "https://aviationweather.gov/data/api/");
                result.put("updatedAt", Instant.now().toString());
                result.put("hubs", hubs);
                cached = result;
                cachedAt = now;
                return result;
            } catch (Exception e) {
                log.warn("Unable to refresh hub weather: {}", e.getMessage());
                if (cached != null) {
                    return cached;
                }
                Map<String, Object> result = new LinkedHashMap<>();
                result.put("source", "NOAA Aviation Weather Center");
                result.put("sourceUrl", "https://aviationweather.gov/data/api/");
                result.put("updatedAt", Instant.now().toString());
                result.put("hubs", List.of());
                result.put("error", "Weather temporarily unavailable");
                return result;
            }
        }
    }

    private static String textOrNull(JsonNode node, String field) {
        return node.hasNonNull(field) ? node.get(field).asText() : null;
    }

    private static Number numberOrNull(JsonNode node, String field) {
        return node.hasNonNull(field) && node.get(field).isNumber() ? node.get(field).numberValue() : null;
    }
}
