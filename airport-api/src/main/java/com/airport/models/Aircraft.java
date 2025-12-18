package com.airport.models;

public class Aircraft {
    private Integer id;
    private String name;
    private String iataCode;
    private String icaoCode;

    // Constructeurs
    public Aircraft() {}

    public Aircraft(Integer id, String name, String icaoCode) {
        this.id = id;
        this.name = name;
        this.icaoCode = icaoCode;
    }

    public Aircraft(Integer id, String name, String iataCode, String icaoCode) {
        this.id = id;
        this.name = name;
        this.iataCode = iataCode;
        this.icaoCode = icaoCode;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getIataCode() { return iataCode; }
    public void setIataCode(String iataCode) { this.iataCode = iataCode; }
    public String getIcaoCode() { return icaoCode; }
    public void setIcaoCode(String icaoCode) { this.icaoCode = icaoCode; }
}