package com.airport.models;
import java.math.BigDecimal;
import java.time.Instant;
public class Airport {
    private Integer id;
    private String ident;
    private String iataCode;
    private String icaoCode;
    private String type;
    private String name;
    private String municipality;
    private BigDecimal latitudeDeg;
    private BigDecimal longitudeDeg;
    private Integer elevationFt;
    private String continent;
    private String isoCountry;
    private String isoRegion;
    private Boolean scheduledService;
    private String tzDatabase;
    private String homeLink;
    private String wikipediaLink;
    private String keywords;
    public Airport() {}

    // 🔹 Constructeur complet
    public Airport(
        Integer id,
        String ident,
        String iataCode,
        String icaoCode,
        String type,
        String name,
        String municipality,
        BigDecimal latitudeDeg,
        BigDecimal longitudeDeg,
        Integer elevationFt,
        String continent,
        String isoCountry,
        String isoRegion,
        Boolean scheduledService,
        String tzDatabase,
        String homeLink,
        String wikipediaLink,
        String keywords
    ) {
        this.id = id;
        this.ident = ident;
        this.iataCode = iataCode;
        this.icaoCode = icaoCode;
        this.type = type;
        this.name = name;
        this.municipality = municipality;
        this.latitudeDeg = latitudeDeg;
        this.longitudeDeg = longitudeDeg;
        this.elevationFt = elevationFt;
        this.continent = continent;
        this.isoCountry = isoCountry;
        this.isoRegion = isoRegion;
        this.scheduledService = scheduledService;
        this.tzDatabase = tzDatabase;
        this.homeLink = homeLink;
        this.wikipediaLink = wikipediaLink;
        this.keywords = keywords;
    }
    private Integer runwayCount;
    private Integer longestRunwayLength;
    private Integer destinationCount;
    
    // Getters et setters
    public Integer getRunwayCount() {
        return runwayCount;
    }
    
    public void setRunwayCount(Integer runwayCount) {
        this.runwayCount = runwayCount;
    }
    
    public Integer getLongestRunwayLength() {
        return longestRunwayLength;
    }
    
    public void setLongestRunwayLength(Integer longestRunwayLength) {
        this.longestRunwayLength = longestRunwayLength;
    }
    
    public Integer getDestinationCount() {
        return destinationCount;
    }
    
    public void setDestinationCount(Integer destinationCount) {
        this.destinationCount = destinationCount;
    }
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    
    public String getIdent() { return ident; }
    public void setIdent(String ident) { this.ident = ident; }
    
    public String getIataCode() { return iataCode; }
    public void setIataCode(String iataCode) { this.iataCode = iataCode; }
    
    public String getIcaoCode() { return icaoCode; }
    public void setIcaoCode(String icaoCode) { this.icaoCode = icaoCode; }
    
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    
    public String getMunicipality() { return municipality; }
    public void setMunicipality(String municipality) { this.municipality = municipality; }
    
    public BigDecimal getLatitudeDeg() { return latitudeDeg; }
    public void setLatitudeDeg(BigDecimal latitudeDeg) { this.latitudeDeg = latitudeDeg; }
    
    public BigDecimal getLongitudeDeg() { return longitudeDeg; }
    public void setLongitudeDeg(BigDecimal longitudeDeg) { this.longitudeDeg = longitudeDeg; }
    
    public Integer getElevationFt() { return elevationFt; }
    public void setElevationFt(Integer elevationFt) { this.elevationFt = elevationFt; }
    
    public String getContinent() { return continent; }
    public void setContinent(String continent) { this.continent = continent; }
    
    public String getIsoCountry() { return isoCountry; }
    public void setIsoCountry(String isoCountry) { this.isoCountry = isoCountry; }
    
    public String getIsoRegion() { return isoRegion; }
    public void setIsoRegion(String isoRegion) { this.isoRegion = isoRegion; }
    
    public Boolean getScheduledService() { return scheduledService; }
    public void setScheduledService(Boolean scheduledService) { this.scheduledService = scheduledService; }
    
    public String getTzDatabase() { return tzDatabase; }
    public void setTzDatabase(String tzDatabase) { this.tzDatabase = tzDatabase; }
    
    public String getHomeLink() { return homeLink; }
    public void setHomeLink(String homeLink) { this.homeLink = homeLink; }
    
    public String getWikipediaLink() { return wikipediaLink; }
    public void setWikipediaLink(String wikipediaLink) { this.wikipediaLink = wikipediaLink; }
    
    public String getKeywords() { return keywords; }
    public void setKeywords(String keywords) { this.keywords = keywords; }
}
