package com.airport.models;

import java.math.BigDecimal;

public class Runway {
    private Integer id;
    private Integer airportRef;
    private String airportIdent;
    private Integer lengthFt;
    private Integer widthFt;
    private String surface;
    private Boolean lighted;
    private Boolean closed;
    private String leIdent;
    private BigDecimal leLatitudeDeg;
    private BigDecimal leLongitudeDeg;
    private Integer leElevationFt;
    private BigDecimal leHeadingDegt;
    private String heIdent;
    private BigDecimal heLatitudeDeg;
    private BigDecimal heLongitudeDeg;
    private Integer heElevationFt;
    private BigDecimal heHeadingDegt;
    private Integer leDisplacedThresholdFt;
    private Integer heDisplacedThresholdFt;
     
    private String airportName;
    private String iataCode;
    private String icaoCode;
    private int parallelCount;
    private int crossingCount;
    private boolean isParallel;
    private boolean isCrossing;
    
    // Getters et setters
    public String getAirportName() {
        return airportName;
    }
    
    public void setAirportName(String airportName) {
        this.airportName = airportName;
    }
    
    
    
    public String getIataCode() {
        return iataCode;
    }
    
    public void setIataCode(String iataCode) {
        this.iataCode = iataCode;
    }
    
    public String getIcaoCode() {
        return icaoCode;
    }
    
    public void setIcaoCode(String icaoCode) {
        this.icaoCode = icaoCode;
    }
    
    public int getParallelCount() {
        return parallelCount;
    }
    
    public void setParallelCount(int parallelCount) {
        this.parallelCount = parallelCount;
    }
    
    public int getCrossingCount() {
        return crossingCount;
    }
    
    public void setCrossingCount(int crossingCount) {
        this.crossingCount = crossingCount;
    }
    
    public boolean getIsParallel() {
        return isParallel;
    }
    
    public void setIsParallel(boolean isParallel) {
        this.isParallel = isParallel;
    }
    
    public boolean getIsCrossing() {
        return isCrossing;
    }
    
    public void setIsCrossing(boolean isCrossing) {
        this.isCrossing = isCrossing;
    }

    // Constructeurs
    public Runway() {}

    public Runway(Integer id, Integer airportRef, String airportIdent, Integer lengthFt, String surface) {
        this.id = id;
        this.airportRef = airportRef;
        this.airportIdent = airportIdent;
        this.lengthFt = lengthFt;
        this.surface = surface;
    }

    public Runway(Integer id, Integer airportRef, String airportIdent, Integer lengthFt, Integer widthFt, 
                  String surface, Boolean lighted, Boolean closed, String leIdent, BigDecimal leLatitudeDeg, 
                  BigDecimal leLongitudeDeg, Integer leElevationFt, BigDecimal leHeadingDegt, String heIdent, 
                  BigDecimal heLatitudeDeg, BigDecimal heLongitudeDeg, Integer heElevationFt, BigDecimal heHeadingDegt) {
        this.id = id;
        this.airportRef = airportRef;
        this.airportIdent = airportIdent;
        this.lengthFt = lengthFt;
        this.widthFt = widthFt;
        this.surface = surface;
        this.lighted = lighted;
        this.closed = closed;
        this.leIdent = leIdent;
        this.leLatitudeDeg = leLatitudeDeg;
        this.leLongitudeDeg = leLongitudeDeg;
        this.leElevationFt = leElevationFt;
        this.leHeadingDegt = leHeadingDegt;
        this.heIdent = heIdent;
        this.heLatitudeDeg = heLatitudeDeg;
        this.heLongitudeDeg = heLongitudeDeg;
        this.heElevationFt = heElevationFt;
        this.heHeadingDegt = heHeadingDegt;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Integer getAirportRef() { return airportRef; }
    public void setAirportRef(Integer airportRef) { this.airportRef = airportRef; }
    public String getAirportIdent() { return airportIdent; }
    public void setAirportIdent(String airportIdent) { this.airportIdent = airportIdent; }
    public Integer getLengthFt() { return lengthFt; }
    public void setLengthFt(Integer lengthFt) { this.lengthFt = lengthFt; }
    public Integer getWidthFt() { return widthFt; }
    public void setWidthFt(Integer widthFt) { this.widthFt = widthFt; }
    public String getSurface() { return surface; }
    public void setSurface(String surface) { this.surface = surface; }
    public Boolean getLighted() { return lighted; }
    public void setLighted(Boolean lighted) { this.lighted = lighted; }
    public Boolean getClosed() { return closed; }
    public void setClosed(Boolean closed) { this.closed = closed; }
    public String getLeIdent() { return leIdent; }
    public void setLeIdent(String leIdent) { this.leIdent = leIdent; }
    public BigDecimal getLeLatitudeDeg() { return leLatitudeDeg; }
    public void setLeLatitudeDeg(BigDecimal leLatitudeDeg) { this.leLatitudeDeg = leLatitudeDeg; }
    public BigDecimal getLeLongitudeDeg() { return leLongitudeDeg; }
    public void setLeLongitudeDeg(BigDecimal leLongitudeDeg) { this.leLongitudeDeg = leLongitudeDeg; }
    public Integer getLeElevationFt() { return leElevationFt; }
    public void setLeElevationFt(Integer leElevationFt) { this.leElevationFt = leElevationFt; }
    public BigDecimal getLeHeadingDegt() { return leHeadingDegt; }
    public void setLeHeadingDegt(BigDecimal leHeadingDegt) { this.leHeadingDegt = leHeadingDegt; }
    public String getHeIdent() { return heIdent; }
    public void setHeIdent(String heIdent) { this.heIdent = heIdent; }
    public BigDecimal getHeLatitudeDeg() { return heLatitudeDeg; }
    public void setHeLatitudeDeg(BigDecimal heLatitudeDeg) { this.heLatitudeDeg = heLatitudeDeg; }
    public BigDecimal getHeLongitudeDeg() { return heLongitudeDeg; }
    public void setHeLongitudeDeg(BigDecimal heLongitudeDeg) { this.heLongitudeDeg = heLongitudeDeg; }
    public Integer getHeElevationFt() { return heElevationFt; }
    public void setHeElevationFt(Integer heElevationFt) { this.heElevationFt = heElevationFt; }
    public BigDecimal getHeHeadingDegt() { return heHeadingDegt; }
    public void setHeHeadingDegt(BigDecimal heHeadingDegt) { this.heHeadingDegt = heHeadingDegt; }
    public Integer getLeDisplacedThresholdFt() { return leDisplacedThresholdFt; }
    public void setLeDisplacedThresholdFt(Integer leDisplacedThresholdFt) { 
        this.leDisplacedThresholdFt = leDisplacedThresholdFt; 
    }
    public Integer getHeDisplacedThresholdFt() { return heDisplacedThresholdFt; }
    public void setHeDisplacedThresholdFt(Integer heDisplacedThresholdFt) { 
        this.heDisplacedThresholdFt = heDisplacedThresholdFt; 
    }
}