
package com.mtube;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class MovieService {

    @Value("${tmdb.api.key}")
    private String apiKey;

    private final RestClient restClient =
            RestClient.create("https://api.themoviedb.org/3");

    public String getPopularMovies() {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/movie/popular")
                        .queryParam("api_key", apiKey)
                        .queryParam("region", "IN")
                        .build())
                .retrieve()
                .body(String.class);
    }

    // Movies currently playing in Indian cinemas
    
public String getNowPlayingMovies(String region) {
    final String validRegion =
            (region != null && region.matches("[A-Za-z]{2}"))
                    ? region.toUpperCase()
                    : "IN";

    return restClient.get()
            .uri(uriBuilder -> uriBuilder
                    .path("/movie/now_playing")
                    .queryParam("api_key", apiKey)
                    .queryParam("region", validRegion)
                    .queryParam("language", "en-US")
                    .build())
            .retrieve()
            .body(String.class);
}


    public String searchMovies(String query) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search/movie")
                        .queryParam("api_key", apiKey)
                        .queryParam("query", query)
                        .build())
                .retrieve()
                .body(String.class);
    }

    public String getMovieDetails(Long movieId) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/movie/{movieId}")
                        .queryParam("api_key", apiKey)
                        .build(movieId))
                .retrieve()
                .body(String.class);
    }
}
