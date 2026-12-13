package com.bluesail.api;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public final class Main {
    private static final String FAREHARBOR = "https://fareharbor.com/embeds/book/catamaranlloret/?button-tags=bluesailcostabrava-asn&ref=bluesailcostabrava-asn&asn=bluesailcostabrava-eur&asn-ref=bluesailcostabrava-asn&full-items=yes&flow=935351";
    private static final String TOUR = """
        {"brand":"Blue Sail Costa Brava","experience":"Catamarán compartido de Lloret de Mar","durationHours":4,"lengthMetres":23,"beamMetres":8,"capacity":123,"priceEUR":48,"departures":[{"weekday":"Saturday","time":"10:45","label":"Morning"},{"weekday":"Saturday","time":"15:00","label":"Afternoon"},{"weekday":"Saturday","time":"19:00","label":"Sunset party"}],"schedule":[{"durationHours":1,"activity":"Navegación de ida"},{"durationHours":2,"activity":"Parada de baño y actividades en cala"},{"durationHours":1,"activity":"Navegación de vuelta"}],"included":["Patrón","Combustible","Material de esnórquel","Limpieza","Seguro","Amarre en puerto base","Animador/DJ","Refrescos","Fruta de temporada","Cerveza","Barbacoa","Colchonetas gigantes"],"boarding":"Playa de Lloret de Mar, frente al Ayuntamiento. Llegar al menos 15 minutos antes.","bookingUrl":"%s","source":"https://bluesailcostabrava.com/lloret/fiesta-barco/catamaran-compartido/"}
        """.formatted(FAREHARBOR);
    private static final String ROUTE = """
        {"title":"Costa Brava desde Lloret de Mar","indicative":true,"disclaimer":"Los puntos y recorrido son orientativos; ruta y fondeo pueden variar según las condiciones del mar y la operativa.","stops":[{"name":"Lloret de Mar","type":"embarque y regreso"},{"name":"Navegación de ida","type":"fase orientativa"},{"name":"Parada en una cala","type":"según condiciones"},{"name":"Regreso a Lloret de Mar","type":"fase orientativa"}]}
        """;

    private Main() { }

    public static void main(String[] args) throws IOException {
        int port = Integer.parseInt(System.getenv().getOrDefault("JAVA_PORT", "8081"));
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.createContext("/api/health", exchange -> serve(exchange, "/api/health", "{\"ok\":true,\"service\":\"blue-sail-java-api\"}"));
        server.createContext("/api/tour", exchange -> serve(exchange, "/api/tour", TOUR));
        server.createContext("/api/route", exchange -> serve(exchange, "/api/route", ROUTE));
        server.createContext("/api/", exchange -> respond(exchange, 404, "{\"error\":\"not_found\"}", false));
        server.setExecutor(new ThreadPoolExecutor(
            2, 8, 30, TimeUnit.SECONDS, new ArrayBlockingQueue<>(128),
            new ThreadPoolExecutor.CallerRunsPolicy()));
        server.start();
        System.out.println("Blue Sail Java API listening on " + port);
    }

    private static void serve(HttpExchange exchange, String expectedPath, String json) throws IOException {
        if (!expectedPath.equals(exchange.getRequestURI().getPath())) {
            respond(exchange, 404, "{\"error\":\"not_found\"}", false);
            return;
        }
        String method = exchange.getRequestMethod();
        if (!"GET".equals(method) && !"HEAD".equals(method)) {
            exchange.getResponseHeaders().set("Allow", "GET, HEAD");
            respond(exchange, 405, "{\"error\":\"method_not_allowed\"}", false);
            return;
        }
        respond(exchange, 200, json, "HEAD".equals(method));
    }

    private static void respond(HttpExchange exchange, int status, String json, boolean headOnly) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        var headers = exchange.getResponseHeaders();
        headers.set("Content-Type", "application/json; charset=utf-8");
        headers.set("Cache-Control", status == 200 ? "public, max-age=300, stale-while-revalidate=600" : "no-store");
        headers.set("X-Content-Type-Options", "nosniff");
        exchange.sendResponseHeaders(status, headOnly ? -1 : bytes.length);
        if (!headOnly) {
            try (var stream = exchange.getResponseBody()) { stream.write(bytes); }
        } else {
            exchange.close();
        }
    }
}
