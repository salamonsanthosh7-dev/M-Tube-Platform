package com.mtube;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ratings")
@CrossOrigin(origins = "http://localhost:5173")
public class RatingController {

    private final ReviewRepository reviewRepository;

    public RatingController(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    // Get average rating for a movie
    @GetMapping("/movie/{movieId}")
    public ResponseEntity<?> getMovieRating(
            @PathVariable Long movieId) {

        List<Review> reviews =
                reviewRepository.findByMovieId(movieId);

        if (reviews.isEmpty()) {
            return ResponseEntity.ok(0.0);
        }

        double average = reviews.stream()
                .mapToInt(Review::getRating)
                .average()
                .orElse(0.0);

        return ResponseEntity.ok(
                Math.round(average * 10.0) / 10.0
        );
    }
}