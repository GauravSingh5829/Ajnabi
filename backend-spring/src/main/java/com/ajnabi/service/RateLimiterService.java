package com.ajnabi.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Lightweight thread-safe rate limiter to block spam, queue flooding, and webhook abuse.
 */
@Service
public class RateLimiterService {

    private static class Window {
        long windowStart;
        final AtomicInteger count = new AtomicInteger(0);

        Window(long now) {
            this.windowStart = now;
        }
    }

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    public boolean allow(String key, int maxRequests, long windowMs) {
        long now = System.currentTimeMillis();
        Window w = windows.compute(key, (k, existing) -> {
            if (existing == null || (now - existing.windowStart) >= windowMs) {
                return new Window(now);
            }
            return existing;
        });
        return w.count.incrementAndGet() <= maxRequests;
    }

    /** Periodically evict stale rate-limit entries to keep memory bounded. */
    @Scheduled(fixedRate = 300_000)
    public void cleanup() {
        long cutoff = System.currentTimeMillis() - 600_000L;
        windows.entrySet().removeIf(e -> e.getValue().windowStart < cutoff);
    }
}
