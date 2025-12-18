package com.airport.models;

import java.math.BigDecimal;

public class Navaid {
    private Integer id;
    private String ident;
    private String name;
    private String type;
    private Integer frequencyKhz;
    private BigDecimal latitudeDeg;
    private BigDecimal longitudeDeg;
    private Integer elevationFt;
    private String isoCountry;
    private String associatedAirport;
    private String usageType;
    private String power;

    // Constructeurs
    public Navaid() {}

    public Navaid(Integer id, String ident, String name, String type, BigDecimal latitudeDeg, 
                  BigDecimal longitudeDeg, String isoCountry) {
        this.id = id;
        this.ident = ident;
        this.name = name;
        this.type = type;
        this.latitudeDeg = latitudeDeg;
        this.longitudeDeg = longitudeDeg;
        this.isoCountry = isoCountry;
    }

    public Navaid(Integer id, String ident, String name, String type, Integer frequencyKhz, 
                  BigDecimal latitudeDeg, BigDecimal longitudeDeg, Integer elevationFt, String isoCountry, 
                  String associatedAirport, String usageType, String power) {
        this.id = id;
        this.ident = ident;
        this.name = name;
        this.type = type;
        this.frequencyKhz = frequencyKhz;
        this.latitudeDeg = latitudeDeg;
        this.longitudeDeg = longitudeDeg;
        this.elevationFt = elevationFt;
        this.isoCountry = isoCountry;
        this.associatedAirport = associatedAirport;
        this.usageType = usageType;
        this.power = power;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getIdent() { return ident; }
    public void setIdent(String ident) { this.ident = ident; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public Integer getFrequencyKhz() { return frequencyKhz; }
    public void setFrequencyKhz(Integer frequencyKhz) { this.frequencyKhz = frequencyKhz; }
    public BigDecimal getLatitudeDeg() { return latitudeDeg; }
    public void setLatitudeDeg(BigDecimal latitudeDeg) { this.latitudeDeg = latitudeDeg; }
    public BigDecimal getLongitudeDeg() { return longitudeDeg; }
    public void setLongitudeDeg(BigDecimal longitudeDeg) { this.longitudeDeg = longitudeDeg; }
    public Integer getElevationFt() { return elevationFt; }
    public void setElevationFt(Integer elevationFt) { this.elevationFt = elevationFt; }
    public String getIsoCountry() { return isoCountry; }
    public void setIsoCountry(String isoCountry) { this.isoCountry = isoCountry; }
    public String getAssociatedAirport() { return associatedAirport; }
    public void setAssociatedAirport(String associatedAirport) { this.associatedAirport = associatedAirport; }
    public String getUsageType() { return usageType; }
    public void setUsageType(String usageType) { this.usageType = usageType; }
    public String getPower() { return power; }
    public void setPower(String power) { this.power = power; }
}