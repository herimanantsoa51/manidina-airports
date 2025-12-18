package com.airport.models;

import java.math.BigDecimal;

public class AirportFrequency {
    private Integer id;
    private Integer airportRef;
    private String airportIdent;
    private String type;
    private String description;
    private BigDecimal frequencyMhz;

    // Constructeurs
    public AirportFrequency() {}

    public AirportFrequency(Integer id, Integer airportRef, String type, BigDecimal frequencyMhz) {
        this.id = id;
        this.airportRef = airportRef;
        this.type = type;
        this.frequencyMhz = frequencyMhz;
    }

    public AirportFrequency(Integer id, Integer airportRef, String airportIdent, String type, 
                            String description, BigDecimal frequencyMhz) {
        this.id = id;
        this.airportRef = airportRef;
        this.airportIdent = airportIdent;
        this.type = type;
        this.description = description;
        this.frequencyMhz = frequencyMhz;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Integer getAirportRef() { return airportRef; }
    public void setAirportRef(Integer airportRef) { this.airportRef = airportRef; }
    public String getAirportIdent() { return airportIdent; }
    public void setAirportIdent(String airportIdent) { this.airportIdent = airportIdent; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public BigDecimal getFrequencyMhz() { return frequencyMhz; }
    public void setFrequencyMhz(BigDecimal frequencyMhz) { this.frequencyMhz = frequencyMhz; }
}