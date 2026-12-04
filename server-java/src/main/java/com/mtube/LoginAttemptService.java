
package com.mtube;

import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final long LOCK_TIME_SECONDS = 15 * 60;

    private final ConcurrentHashMap<String, Attempt> attempts =
            new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        Attempt attempt = attempts.get(key);

        if (attempt == null) {
            return false;
        }

        if (attempt.lockedUntil != null) {
            if (Instant.now().isBefore(attempt.lockedUntil)) {
                return true;
            }
            attempts.remove(key);
        }

        return false;
    }

    public void loginFailed(String key) {
        attempts.compute(key, (k, oldAttempt) -> {
            Attempt attempt = oldAttempt == null
                    ? new Attempt() : oldAttempt;

            attempt.failures++;

            if (attempt.failures >= MAX_ATTEMPTS) {
                attempt.lockedUntil =
                        Instant.now().plusSeconds(LOCK_TIME_SECONDS);
            }

            return attempt;
        });
    }

    public void loginSucceeded(String key) {
        attempts.remove(key);
    }

    private static class Attempt {
        private int failures;
        private Instant lockedUntil;
    }
}
