package com.airport.models;


public class Country {
    private int id;
    private String isoCode;
    private String name;
    private String continent;
    private String wikipediaLink;
    private String keywords;
    private String dafifCode;

    // Constructeurs
    public Country() {}

    public Country(int id, String isoCode, String name, String continent, 
                   String wikipediaLink, String keywords, String dafifCode) {
        this.id = id;
        this.isoCode = isoCode;
        this.name = name;
        this.continent = continent;
        this.wikipediaLink = wikipediaLink;
        this.keywords = keywords;
        this.dafifCode = dafifCode;
    }

    // Getters & Setters
    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getIsoCode() { return isoCode; }
    public void setIsoCode(String isoCode) { this.isoCode = isoCode; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getContinent() { return continent; }
    public void setContinent(String continent) { this.continent = continent; }

    public String getWikipediaLink() { return wikipediaLink; }
    public void setWikipediaLink(String wikipediaLink) { this.wikipediaLink = wikipediaLink; }

    public String getKeywords() { return keywords; }
    public void setKeywords(String keywords) { this.keywords = keywords; }

    public String getDafifCode() { return dafifCode; }
    public void setDafifCode(String dafifCode) { this.dafifCode = dafifCode; }
}

