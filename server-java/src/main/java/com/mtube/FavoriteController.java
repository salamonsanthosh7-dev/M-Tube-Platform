
package com.mtube;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteRepository favoriteRepository;
    private final UserRepository userRepository;

    public FavoriteController(
            FavoriteRepository favoriteRepository,
            UserRepository userRepository) {
        this.favoriteRepository = favoriteRepository;
        this.userRepository = userRepository;
    }

    private boolean ownsAccount(Long userId, Authentication authentication) {
        return userRepository.findByEmail(authentication.getName())
                .map(user -> user.getId().equals(userId))
                .orElse(false);
    }

    @PostMapping("/{userId}/{movieId}")
    public ResponseEntity<?> addFavorite(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        if (favoriteRepository.existsByUserIdAndMovieId(userId, movieId)) {
            return ResponseEntity.ok("Movie already in favorites!");
        }

        favoriteRepository.save(new Favorite(userId, movieId));
        return ResponseEntity.ok("Movie added to favorites!");
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getFavorites(
            @PathVariable Long userId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        List<Favorite> favorites = favoriteRepository.findByUserId(userId);
        return ResponseEntity.ok(favorites);
    }

    @DeleteMapping("/{userId}/{movieId}")
    public ResponseEntity<?> removeFavorite(
            @PathVariable Long userId,
            @PathVariable Long movieId,
            Authentication authentication) {

        if (!ownsAccount(userId, authentication)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Access denied");
        }

        favoriteRepository.deleteByUserIdAndMovieId(userId, movieId);
        return ResponseEntity.ok("Movie removed from favorites!");
    }
}
