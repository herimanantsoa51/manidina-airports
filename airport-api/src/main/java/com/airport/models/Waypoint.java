package com.airport.models;

import java.math.BigDecimal;

public class Waypoint {
    private Integer id;
    private String countryCode;
    private String countryName;
    private String ident;
    private BigDecimal latitude;
    private BigDecimal longitude;

    // Constructeurs
    public Waypoint() {}

    public Waypoint(Integer id, String ident, BigDecimal latitude, BigDecimal longitude, String countryCode) {
        this.id = id;
        this.ident = ident;
        this.latitude = latitude;
        this.longitude = longitude;
        this.countryCode = countryCode;
    }

    public Waypoint(Integer id, String countryCode, String countryName, String ident, 
                    BigDecimal latitude, BigDecimal longitude) {
        this.id = id;
        this.countryCode = countryCode;
        this.countryName = countryName;
        this.ident = ident;
        this.latitude = latitude;
        this.longitude = longitude;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public String getCountryName() { return countryName; }
    public void setCountryName(String countryName) { this.countryName = countryName; }
    public String getIdent() { return ident; }
    public void setIdent(String ident) { this.ident = ident; }
    public BigDecimal getLatitude() { return latitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
    public BigDecimal getLongitude() { return longitude; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
}