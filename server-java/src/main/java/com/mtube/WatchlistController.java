
package com.mtube;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/watchlist")
public class WatchlistController {

    private final WatchlistRepository watchlistRepository;
    private final UserRepository userRepository;

    public WatchlistController(
            WatchlistRepository watchlistRepository,
            UserRepository userRepository) {
        this.watchlistRepository = watchlistRepository;
        this.userRepository = userRepository;
    }

    private boolean ownsAccount(Long userId, Authentication authentication) {
        return userRepository.findByEmail(authentication.getName())
                .map(user -> user.getId().equals(userId))
                .orElse(false);
    }

    @PostMapping("/{userId}/{movieId}")
    public ResponseEntity<?> addToWatchlist(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        if (watchlistRepository.existsByUserIdAndMovieId(userId, movieId)) {
            return ResponseEntity.ok("Movie already in watchlist!");
        }

        watchlistRepository.save(new Watchlist(userId, movieId));
        return ResponseEntity.ok("Movie added to watchlist!");
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getWatchlist(
            @PathVariable Long userId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        List<Watchlist> movies = watchlistRepository.findByUserId(userId);
        return ResponseEntity.ok(movies);
    }

    @DeleteMapping("/{userId}/{movieId}")
    public ResponseEntity<?> removeFromWatchlist(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        watchlistRepository.deleteByUserIdAndMovieId(userId, movieId);
        return ResponseEntity.ok("Movie removed from watchlist!");
    }
}
