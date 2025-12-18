package com.airport.models;
import java.time.Instant;

public class Route {
    private Integer id;
    private String airlineCode;
    private Integer airlineId;
    private String sourceAirportCode;
    private Integer sourceAirportId;
    private String destinationAirportCode;
    private Integer destinationAirportId;
    private Boolean codeshare;
    private Integer stops;
    private Instant createdAt;

    // Constructeurs
    public Route() {}

    public Route(Integer id, String airlineCode, String sourceAirportCode, String destinationAirportCode) {
        this.id = id;
        this.airlineCode = airlineCode;
        this.sourceAirportCode = sourceAirportCode;
        this.destinationAirportCode = destinationAirportCode;
        this.stops = 0;
        this.codeshare = false;
    }

    public Route(Integer id, String airlineCode, Integer airlineId, String sourceAirportCode, 
                 Integer sourceAirportId, String destinationAirportCode, Integer destinationAirportId, 
                 Boolean codeshare, Integer stops, Instant createdAt) {
        this.id = id;
        this.airlineCode = airlineCode;
        this.airlineId = airlineId;
        this.sourceAirportCode = sourceAirportCode;
        this.sourceAirportId = sourceAirportId;
        this.destinationAirportCode = destinationAirportCode;
        this.destinationAirportId = destinationAirportId;
        this.codeshare = codeshare;
        this.stops = stops;
        this.createdAt = createdAt;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getAirlineCode() { return airlineCode; }
    public void setAirlineCode(String airlineCode) { this.airlineCode = airlineCode; }
    public Integer getAirlineId() { return airlineId; }
    public void setAirlineId(Integer airlineId) { this.airlineId = airlineId; }
    public String getSourceAirportCode() { return sourceAirportCode; }
    public void setSourceAirportCode(String sourceAirportCode) { this.sourceAirportCode = sourceAirportCode; }
    public Integer getSourceAirportId() { return sourceAirportId; }
    public void setSourceAirportId(Integer sourceAirportId) { this.sourceAirportId = sourceAirportId; }
    public String getDestinationAirportCode() { return destinationAirportCode; }
    public void setDestinationAirportCode(String destinationAirportCode) { this.destinationAirportCode = destinationAirportCode; }
    public Integer getDestinationAirportId() { return destinationAirportId; }
    public void setDestinationAirportId(Integer destinationAirportId) { this.destinationAirportId = destinationAirportId; }
    public Boolean getCodeshare() { return codeshare; }
    public void setCodeshare(Boolean codeshare) { this.codeshare = codeshare; }
    public Integer getStops() { return stops; }
    public void setStops(Integer stops) { this.stops = stops; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}