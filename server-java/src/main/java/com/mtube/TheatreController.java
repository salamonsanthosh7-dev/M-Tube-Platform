
package com.mtube;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

@RestController
@RequestMapping("/api/theatres")
@CrossOrigin(origins = {
    "http://localhost:5173",
    "https://m-tube-platform-9jym0qvll-salamonsanthosh7-dev.vercel.app"
})
public class TheatreController {

    private static final String OVERPASS_URL =
            "https://overpass.private.coffee/api/interpreter";

    private static final String NOMINATIM_URL =
            "https://nominatim.openstreetmap.org/search";

    private static final String USER_AGENT =
            "M-Tube/1.0 (https://github.com/salamonsanthosh7-dev/M-Tube-Platform)";

    private final RestTemplate restTemplate = new RestTemplate();

    private final ConcurrentMap<String, CityLocation> cityCache =
            new ConcurrentHashMap<>();

    private final ConcurrentMap<String, CachedPlaces> placesCache =
            new ConcurrentHashMap<>();

    private final Object nominatimLock = new Object();

    private long lastGeocodeRequest = 0;

    // Nearby cinema search
    @GetMapping("/nearby")
    public ResponseEntity<Map<String, Object>> getNearbyTheatres(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5000") int radius) {

        if (!Double.isFinite(lat) || !Double.isFinite(lng)
                || lat < -90 || lat > 90
                || lng < -180 || lng > 180) {
            return ResponseEntity.badRequest()
                    .body(response(List.of(), "Invalid location coordinates"));
        }

        int safeRadius = Math.max(500, Math.min(radius, 25000));

        String query = String.format(
                Locale.US,
                "[out:json][timeout:25];"
                + "nwr(around:%d,%.6f,%.6f)[\"amenity\"=\"cinema\"];"
                + "out center tags;",
                safeRadius, lat, lng
        );

        try {
            List<Map<String, Object>> places = cachedPlaces(
                    "nearby:" + lat + ":" + lng + ":" + safeRadius,
                    query,
                    null
            );

            return ResponseEntity.ok(response(places, null));

        } catch (RestClientException e) {
            return serviceUnavailable();
        }
    }

    // Search cinemas by city
    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> searchTheatresByCity(
            @RequestParam String city) {

        if (city == null || city.isBlank() || city.length() > 100) {
            return ResponseEntity.badRequest()
                    .body(response(List.of(), "Enter a valid city name"));
        }

        try {
            CityLocation location = geocodeCity(city.trim());

            if (location == null) {
                return ResponseEntity.ok(response(
                        List.of(), "City not found. Please try another city."
                ));
            }

            String query;

            // Use the city's boundary bounding box when reasonably sized.
            if ((location.north() - location.south() <= 1.0)
                    && (location.east() - location.west() <= 1.0)) {

                query = String.format(
                        Locale.US,
                        "[out:json][timeout:25];"
                        + "nwr[\"amenity\"=\"cinema\"]"
                        + "(%.6f,%.6f,%.6f,%.6f);"
                        + "out center tags;",
                        location.south(),
                        location.west(),
                        location.north(),
                        location.east()
                );

            } else {
                // Use a 25 km search around the city centre for large areas.
                query = String.format(
                        Locale.US,
                        "[out:json][timeout:25];"
                        + "nwr(around:25000,%.6f,%.6f)"
                        + "[\"amenity\"=\"cinema\"];"
                        + "out center tags;",
                        location.lat(), location.lng()
                );
            }

            List<Map<String, Object>> places = cachedPlaces(
                    "city:" + city.trim().toLowerCase(Locale.ROOT),
                    query,
                    city.trim()
            );

            return ResponseEntity.ok(response(places, null));

        } catch (RestClientException e) {
            return serviceUnavailable();
        }
    }

    // Convert a city name into coordinates using Nominatim.
    private CityLocation geocodeCity(String city) {

        String key = city.toLowerCase(Locale.ROOT);

        CityLocation cached = cityCache.get(key);
        if (cached != null) {
            return cached;
        }

        synchronized (nominatimLock) {

            cached = cityCache.get(key);
            if (cached != null) {
                return cached;
            }

            // Respect Nominatim's maximum one request per second policy.
            long elapsed = System.currentTimeMillis() - lastGeocodeRequest;
            long wait = 1000 - elapsed;

            if (wait > 0) {
                try {
                    Thread.sleep(wait);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(
                            "City search was interrupted", e
                    );
                }
            }

            lastGeocodeRequest = System.currentTimeMillis();

            URI uri = UriComponentsBuilder
                    .fromUriString(NOMINATIM_URL)
                    .queryParam("format", "jsonv2")
                    .queryParam("limit", 1)
                    .queryParam("countrycodes", "in")
                    .queryParam("q", city + ", India")
                    .build()
                    .encode()
                    .toUri();

            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.USER_AGENT, USER_AGENT);
            headers.set(HttpHeaders.REFERER,
                    "https://github.com/salamonsanthosh7-dev/M-Tube-Platform");

            HttpEntity<Void> request = new HttpEntity<>(headers);

            ResponseEntity<List<Map<String, Object>>> result =
                    restTemplate.exchange(
                            uri,
                            HttpMethod.GET,
                            request,
                            new ParameterizedTypeReference<
                                    List<Map<String, Object>>>() {}
                    );

            List<Map<String, Object>> results = result.getBody();

            if (results == null || results.isEmpty()) {
                return null;
            }

            Map<String, Object> first = results.get(0);

            double lat = Double.parseDouble(
                    first.get("lat").toString()
            );

            double lng = Double.parseDouble(
                    first.get("lon").toString()
            );

            double south = lat - 0.15;
            double north = lat + 0.15;
            double west = lng - 0.15;
            double east = lng + 0.15;

            Object boundingBox = first.get("boundingbox");

            if (boundingBox instanceof List<?> box && box.size() >= 4) {
                south = Double.parseDouble(box.get(0).toString());
                north = Double.parseDouble(box.get(1).toString());
                west = Double.parseDouble(box.get(2).toString());
                east = Double.parseDouble(box.get(3).toString());
            }

            CityLocation location = new CityLocation(
                    lat, lng, south, west, north, east
            );

            cityCache.put(key, location);

            return location;
        }
    }

    // Query OpenStreetMap's Overpass API.
    private Map<String, Object> queryOverpass(String query) {

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.set(HttpHeaders.USER_AGENT, USER_AGENT);

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add("data", query);

        HttpEntity<MultiValueMap<String, String>> request =
                new HttpEntity<>(form, headers);

        ResponseEntity<Map<String, Object>> result =
                restTemplate.exchange(
                        OVERPASS_URL,
                        HttpMethod.POST,
                        request,
                        new ParameterizedTypeReference<
                                Map<String, Object>>() {}
                );

        return result.getBody() == null
                ? Map.of()
                : result.getBody();
    }

    // Cache cinema results for five minutes.
    private synchronized List<Map<String, Object>> cachedPlaces(
            String cacheKey,
            String query,
            String cityFallback) {

        CachedPlaces cached = placesCache.get(cacheKey);

        if (cached != null
                && System.currentTimeMillis() - cached.timestamp() < 300000) {
            return cached.places();
        }

        Map<String, Object> data = queryOverpass(query);

        List<Map<String, Object>> places =
                convertElements(data, cityFallback);

        placesCache.put(
                cacheKey,
                new CachedPlaces(System.currentTimeMillis(), places)
        );

        return places;
    }

    // Convert OpenStreetMap elements into a frontend-friendly structure.
    private List<Map<String, Object>> convertElements(
            Map<String, Object> data,
            String cityFallback) {

        List<Map<String, Object>> places = new ArrayList<>();

        Object rawElements = data.get("elements");

        if (!(rawElements instanceof List<?> elements)) {
            return places;
        }

        for (Object item : elements) {

            if (!(item instanceof Map<?, ?> element)) {
                continue;
            }

            if (!(element.get("tags") instanceof Map<?, ?> tags)) {
                continue;
            }

            Double lat = coordinate(element, "lat");
            Double lng = coordinate(element, "lon");

            if (lat == null || lng == null) {
                continue;
            }

            String type = Objects.toString(element.get("type"), "node");
            String id = Objects.toString(element.get("id"), "");

            if (id.isBlank()) {
                continue;
            }

            String name = firstNonBlank(
                    tags.get("name"),
                    tags.get("brand"),
                    tags.get("operator"),
                    "Cinema"
            );

            String address = buildAddress(tags, cityFallback);

            String osmUrl =
                    "https://www.openstreetmap.org/" + type + "/" + id;

            String googleMapsUrl = UriComponentsBuilder
                    .fromUriString("https://www.google.com/maps/search/")
                    .queryParam("api", "1")
                    .queryParam("query", name + " " + address)
                    .build()
                    .encode()
                    .toUriString();

            Map<String, Object> place = new LinkedHashMap<>();

            place.put("id", "osm_" + type + "_" + id);
            place.put("displayName", Map.of("text", name));
            place.put("formattedAddress", address);
            place.put("location", Map.of(
                    "latitude", lat,
                    "longitude", lng
            ));

            // Keep the old link field for frontend compatibility.
            place.put("googleMapsUri", googleMapsUrl);
            place.put("osmUrl", osmUrl);

            if (tags.get("website") != null) {
                place.put("website", tags.get("website"));
            }

            if (tags.get("phone") != null) {
                place.put("phone", tags.get("phone"));
            }

            if (tags.get("operator") != null) {
                place.put("operator", tags.get("operator"));
            }

            places.add(place);
        }

        return places;
    }

    private Double coordinate(Map<?, ?> element, String field) {

        Object value = element.get(field);

        if (value instanceof Number number) {
            return number.doubleValue();
        }

        Object centerObject = element.get("center");

        if (centerObject instanceof Map<?, ?> center
                && center.get(field) instanceof Number number) {
            return number.doubleValue();
        }

        return null;
    }

    private String buildAddress(Map<?, ?> tags, String cityFallback) {

        List<String> parts = new ArrayList<>();

        for (String key : List.of(
                "addr:housenumber",
                "addr:street",
                "addr:suburb",
                "addr:city",
                "addr:state",
                "addr:postcode"
        )) {
            Object value = tags.get(key);

            if (value != null && !value.toString().isBlank()) {
                parts.add(value.toString());
            }
        }

        if (parts.isEmpty()) {
            return cityFallback == null
                    ? "Address not available in OpenStreetMap"
                    : cityFallback;
        }

        return String.join(", ", parts);
    }

    private String firstNonBlank(Object... values) {

        for (Object value : values) {
            if (value != null && !value.toString().isBlank()) {
                return value.toString();
            }
        }

        return "Cinema";
    }

    private Map<String, Object> response(
            List<Map<String, Object>> places,
            String message) {

        Map<String, Object> body = new LinkedHashMap<>();

        body.put("places", places);
        body.put("source", "OpenStreetMap");
        body.put("attribution", "© OpenStreetMap contributors");

        if (message != null) {
            body.put("message", message);
        }

        return body;
    }

    private ResponseEntity<Map<String, Object>> serviceUnavailable() {

        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(response(
                        List.of(),
                        "The free theatre data service is temporarily unavailable. Please try again later."
                ));
    }

    private record CityLocation(
            double lat,
            double lng,
            double south,
            double west,
            double north,
            double east) {}

    private record CachedPlaces(
            long timestamp,
            List<Map<String, Object>> places) {}
}
