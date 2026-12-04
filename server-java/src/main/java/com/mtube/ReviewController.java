
package com.mtube;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reviews")
@CrossOrigin(origins = "http://localhost:5173")
public class ReviewController {

    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public ReviewController(
            ReviewRepository reviewRepository,
            UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
    }

    private boolean ownsAccount(Long userId, Authentication authentication) {
        return userRepository.findByEmail(authentication.getName())
                .map(user -> user.getId().equals(userId))
                .orElse(false);
    }

    @PostMapping("/{userId}/{movieId}")
    public ResponseEntity<?> addReview(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            @RequestBody Review review,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        if (!isValidRating(review.getRating())
                || review.getComment() == null
                || review.getComment().isBlank()
                || review.getComment().length() > 2000) {
            return ResponseEntity.badRequest()
                    .body("Enter a valid rating and review (maximum 2000 characters)");
        }

        if (reviewRepository.existsByUserIdAndMovieId(userId, movieId)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("You have already reviewed this movie");
        }

        review.setUserId(userId);
        review.setMovieId(movieId);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewRepository.save(review));
    }

    @GetMapping("/movie/{movieId}")
    public List<Review> getMovieReviews(@PathVariable Long movieId) {
        return reviewRepository.findByMovieId(movieId);
    }

    @GetMapping("/user/{userId}")
    public List<Review> getUserReviews(@PathVariable Long userId) {
        return reviewRepository.findByUserId(userId);
    }

    @PutMapping("/{userId}/{movieId}")
    @Transactional
    public ResponseEntity<?> updateReview(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            @RequestBody Review updatedReview,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        if (!isValidRating(updatedReview.getRating())
                || updatedReview.getComment() == null
                || updatedReview.getComment().isBlank()
                || updatedReview.getComment().length() > 2000) {
            return ResponseEntity.badRequest()
                    .body("Enter a valid rating and review (maximum 2000 characters)");
        }

        Review existingReview = reviewRepository
                .findByUserId(userId)
                .stream()
                .filter(review -> review.getMovieId().equals(movieId))
                .findFirst()
                .orElse(null);

        if (existingReview == null) {
            return ResponseEntity.notFound().build();
        }

        existingReview.setRating(updatedReview.getRating());
        existingReview.setComment(updatedReview.getComment());

        return ResponseEntity.ok(reviewRepository.save(existingReview));
    }

    @DeleteMapping("/{userId}/{movieId}")
    @Transactional
    public ResponseEntity<?> deleteReview(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        if (!reviewRepository.existsByUserIdAndMovieId(userId, movieId)) {
            return ResponseEntity.notFound().build();
        }

        reviewRepository.deleteByUserIdAndMovieId(userId, movieId);

        return ResponseEntity.ok("Review deleted successfully");
    }

    private boolean isValidRating(Integer rating) {
        return rating != null && rating >= 1 && rating <= 10;
    }
}
