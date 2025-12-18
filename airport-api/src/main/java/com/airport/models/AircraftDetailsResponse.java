package com.airport.models;

import java.util.List;

public class AircraftDetailsResponse {
    private Aircraft aircraft;
    private List<AircraftRoute> routes;
    private AircraftStatistics statistics;
    private List<TopAirline> topAirlines;

    // Constructeurs
    public AircraftDetailsResponse() {}

    public AircraftDetailsResponse(Aircraft aircraft, List<AircraftRoute> routes, 
                                   AircraftStatistics statistics, List<TopAirline> topAirlines) {
        this.aircraft = aircraft;
        this.routes = routes;
        this.statistics = statistics;
        this.topAirlines = topAirlines;
    }

    // Getters & Setters
    public Aircraft getAircraft() { return aircraft; }
    public void setAircraft(Aircraft aircraft) { this.aircraft = aircraft; }
    public List<AircraftRoute> getRoutes() { return routes; }
    public void setRoutes(List<AircraftRoute> routes) { this.routes = routes; }
    public AircraftStatistics getStatistics() { return statistics; }
    public void setStatistics(AircraftStatistics statistics) { this.statistics = statistics; }
    public List<TopAirline> getTopAirlines() { return topAirlines; }
    public void setTopAirlines(List<TopAirline> topAirlines) { this.topAirlines = topAirlines; }

    // Classes internes
    public static class AircraftRoute {
        private Integer routeId;
        private String airlineCode;
        private String airlineName;
        private String sourceCode;
        private String sourceName;
        private String sourceCity;
        private String destinationCode;
        private String destinationName;
        private String destinationCity;
        private Integer airlineId;
        private Integer stops;

        // Constructeur
        public AircraftRoute() {}

        // Getters & Setters
        public Integer getRouteId() { return routeId; }
        public void setRouteId(Integer routeId) { this.routeId = routeId; }
        public String getAirlineCode() { return airlineCode; }
        public void setAirlineCode(String airlineCode) { this.airlineCode = airlineCode; }
        public String getAirlineName() { return airlineName; }
        public void setAirlineName(String airlineName) { this.airlineName = airlineName; }
        public String getSourceCode() { return sourceCode; }
        public void setSourceCode(String sourceCode) { this.sourceCode = sourceCode; }
        public String getSourceName() { return sourceName; }
        public void setSourceName(String sourceName) { this.sourceName = sourceName; }
        public String getSourceCity() { return sourceCity; }
        public void setSourceCity(String sourceCity) { this.sourceCity = sourceCity; }
        public String getDestinationCode() { return destinationCode; }
        public void setDestinationCode(String destinationCode) { this.destinationCode = destinationCode; }
        public String getDestinationName() { return destinationName; }
        public void setDestinationName(String destinationName) { this.destinationName = destinationName; }
        public String getDestinationCity() { return destinationCity; }
        public void setDestinationCity(String destinationCity) { this.destinationCity = destinationCity; }
        public Integer getStops() { return stops; }
        public void setStops(Integer stops) { this.stops = stops; }
        public Integer getAirlineId(){ return(airlineId);}
        public void setAirlineId(Integer airlineid){this.airlineId=airlineid;}
    }

    public static class AircraftStatistics {
        private Integer totalRoutes;
        private Integer airlinesUsing;
        private Integer countriesServed;
        private Integer airportsServed;

        // Constructeur
        public AircraftStatistics() {}

        public AircraftStatistics(Integer totalRoutes, Integer airlinesUsing, 
                                 Integer countriesServed, Integer airportsServed) {
            this.totalRoutes = totalRoutes;
            this.airlinesUsing = airlinesUsing;
            this.countriesServed = countriesServed;
            this.airportsServed = airportsServed;
        }

        // Getters & Setters
        public Integer getTotalRoutes() { return totalRoutes; }
        public void setTotalRoutes(Integer totalRoutes) { this.totalRoutes = totalRoutes; }
        public Integer getAirlinesUsing() { return airlinesUsing; }
        public void setAirlinesUsing(Integer airlinesUsing) { this.airlinesUsing = airlinesUsing; }
        public Integer getCountriesServed() { return countriesServed; }
        public void setCountriesServed(Integer countriesServed) { this.countriesServed = countriesServed; }
        public Integer getAirportsServed() { return airportsServed; }
        public void setAirportsServed(Integer airportsServed) { this.airportsServed = airportsServed; }
    }

    public static class TopAirline {
        private Integer id;
        private String code;
        private String name;
        private Integer count;

        // Constructeur
        public TopAirline() {}

        public TopAirline(Integer id,String code, String name, Integer count) {
            this.code = code;
            this.name = name;
            this.count = count;
            this.id = id;
        }

        // Getters & Setters
        public String getCode() { return code; }
        public void setCode(String code) { this.code = code; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Integer getCount() { return count; }
        public void setCount(Integer count) { this.count = count; }
        public Integer getId() { return(this.id);}
        public void setId(Integer id){this.id=id;}
    }
}