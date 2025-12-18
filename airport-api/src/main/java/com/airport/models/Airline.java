package com.airport.models;

public class Airline {
    private Integer id;
    private String name;
    private String alias;
    private String iataCode;
    private String icaoCode;
    private String callsign;
    private String country;
    private Boolean active;

    // Constructeurs
    public Airline() {}

    public Airline(Integer id, String name, String iataCode, String icaoCode, String country, Boolean active) {
        this.id = id;
        this.name = name;
        this.iataCode = iataCode;
        this.icaoCode = icaoCode;
        this.country = country;
        this.active = active;
    }

    public Airline(Integer id, String name, String alias, String iataCode, 
                   String icaoCode, String callsign, String country, Boolean active) {
        this.id = id;
        this.name = name;
        this.alias = alias;
        this.iataCode = iataCode;
        this.icaoCode = icaoCode;
        this.callsign = callsign;
        this.country = country;
        this.active = active;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getAlias() { return alias; }
    public void setAlias(String alias) { this.alias = alias; }
    public String getIataCode() { return iataCode; }
    public void setIataCode(String iataCode) { this.iataCode = iataCode; }
    public String getIcaoCode() { return icaoCode; }
    public void setIcaoCode(String icaoCode) { this.icaoCode = icaoCode; }
    public String getCallsign() { return callsign; }
    public void setCallsign(String callsign) { this.callsign = callsign; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public String getName(){return(this.name);}
    public void setName(String name){this.name=name;}


} 
