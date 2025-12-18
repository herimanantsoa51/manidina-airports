package com.airport.models;

import java.time.Instant;

public class AirportComment {
    private Integer id;
    private Integer threadRef;
    private Integer airportRef;
    private String airportIdent;
    private Instant date;
    private String memberNickname;
    private String subject;
    private String body;
    private Instant createdAt;

    // Constructeurs
    public AirportComment() {}

    public AirportComment(Integer id, Integer airportRef, String airportIdent, String memberNickname, String body) {
        this.id = id;
        this.airportRef = airportRef;
        this.airportIdent = airportIdent;
        this.memberNickname = memberNickname;
        this.body = body;
        this.date = Instant.now();
        this.createdAt = Instant.now();
    }

    public AirportComment(Integer id, Integer threadRef, Integer airportRef, String airportIdent, 
                          Instant date, String memberNickname, String subject, String body, Instant createdAt) {
        this.id = id;
        this.threadRef = threadRef;
        this.airportRef = airportRef;
        this.airportIdent = airportIdent;
        this.date = date;
        this.memberNickname = memberNickname;
        this.subject = subject;
        this.body = body;
        this.createdAt = createdAt;
    }

    // Getters & Setters
    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Integer getThreadRef() { return threadRef; }
    public void setThreadRef(Integer threadRef) { this.threadRef = threadRef; }
    public Integer getAirportRef() { return airportRef; }
    public void setAirportRef(Integer airportRef) { this.airportRef = airportRef; }
    public String getAirportIdent() { return airportIdent; }
    public void setAirportIdent(String airportIdent) { this.airportIdent = airportIdent; }
    public Instant getDate() { return date; }
    public void setDate(Instant date) { this.date = date; }
    public String getMemberNickname() { return memberNickname; }
    public void setMemberNickname(String memberNickname) { this.memberNickname = memberNickname; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getBody() { return body; }
    public void setBody(String body) { this.body = body; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}