package com.airport.controllers;

import com.airport.services.WeatherService;
import io.javalin.http.Context;

public class WeatherController {
    private static final WeatherService service = new WeatherService();

    public static void getHubWeather(Context ctx) {
        ctx.json(service.getHubWeather());
    }
}
