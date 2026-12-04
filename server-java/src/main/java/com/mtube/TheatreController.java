package com.mtube;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/theatres")
@CrossOrigin(origins = "http://localhost:5173")
public class TheatreController {

    @Value("${google.maps.api.key}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    @GetMapping("/nearby")
    public ResponseEntity<String> getNearbyTheatres(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5000") int radius) {

        String url = "https://places.googleapis.com/v1/places:searchNearby";

        HttpHeaders headers = createHeaders();
        Map<String, Object> circle = Map.of(
                "center", Map.of("latitude", lat, "longitude", lng),
                "radius", Math.min(Math.max(radius, 1), 50000)
        );
        Map<String, Object> body = Map.of(
                "includedTypes", List.of("movie_theater"),
                "maxResultCount", 20,
                "locationRestriction", Map.of("circle", circle)
        );

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
        ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
        return ResponseEntity.ok(response.getBody());
    }

    @GetMapping("/search")
    public ResponseEntity<String> searchTheatresByCity(@RequestParam String city) {
        if (city == null || city.isBlank() || city.length() > 100) {
            return ResponseEntity.badRequest().body("{\"message\":\"Enter a valid city name\"}");
        }

        String url = "https://places.googleapis.com/v1/places:searchText";
        Map<String, Object> body = Map.of(
                "textQuery", "movie theatres in " + city.trim() + ", India",
                "includedType", "movie_theater",
                "strictTypeFiltering", true,
                "pageSize", 20
        );

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, createHeaders());
        ResponseEntity<String> response = restTemplate.postForEntity(url, request, String.class);
        return ResponseEntity.ok(response.getBody());
    }

    private HttpHeaders createHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.set("X-Goog-Api-Key", apiKey);
        headers.set("X-Goog-FieldMask",
                "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.googleMapsUri");
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }
}
