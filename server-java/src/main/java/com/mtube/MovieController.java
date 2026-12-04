
package com.mtube;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/movies")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    @GetMapping("/popular")
    public String getPopularMovies() {
        return movieService.getPopularMovies();
    }

    @GetMapping("/now-playing")
    public String getNowPlayingMovies(
            @RequestParam(defaultValue = "IN") String region) {
        return movieService.getNowPlayingMovies(region);
    }

    @GetMapping("/search")
    public String searchMovies(@RequestParam String query) {
        return movieService.searchMovies(query);
    }

    @GetMapping("/{movieId}")
    public String getMovieDetails(@PathVariable Long movieId) {
        return movieService.getMovieDetails(movieId);
    }
}
