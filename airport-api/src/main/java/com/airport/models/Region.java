package com.airport.models;

public class Region {
    private Integer id;
    private String code;
    private String localCode;
    private String name;
    private String continent;
    private String isoCountry;
    private String wikipediaLink;
    private String keywords;

    // Constructeurs
    public Region() {}

    public Region(Integer id, String code, String name, String continent, String isoCountry) {
        this.id = id;
        this.code = code;
        this.name = name;
        this.continent = continent;
        this.isoCountry = isoCountry;
    }

    public Region(Integer id, String code, String localCode, String name, String continent, 
                  String isoCountry, String wikipediaLink, String keywords) {
        this.id = id;
        this.code = code;
        this.localCode = localCode;
        this.name = name;
        this.continent = continent;
        this.isoCountry = isoCountry;
        this.wikipediaLink = wikipediaLink;
        this.keywords = keywords;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getLocalCode() { return localCode; }
    public void setLocalCode(String localCode) { this.localCode = localCode; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getContinent() { return continent; }
    public void setContinent(String continent) { this.continent = continent; }
    public String getIsoCountry() { return isoCountry; }
    public void setIsoCountry(String isoCountry) { this.isoCountry = isoCountry; }
    public String getWikipediaLink() { return wikipediaLink; }
    public void setWikipediaLink(String wikipediaLink) { this.wikipediaLink = wikipediaLink; }
    public String getKeywords() { return keywords; }
    public void setKeywords(String keywords) { this.keywords = keywords; }
}