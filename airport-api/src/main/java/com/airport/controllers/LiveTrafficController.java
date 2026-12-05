package com.airport.controllers;

import com.airport.services.LiveTrafficService;
import io.javalin.http.Context;

public class LiveTrafficController {
    private static final LiveTrafficService service = new LiveTrafficService();

    public static void getHubTraffic(Context ctx) {
        ctx.json(service.getHubTraffic());
    }
}
