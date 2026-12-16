package com.ajnabi.controller;

import com.ajnabi.model.ReportRequest;
import com.ajnabi.service.DiscordService;
import com.ajnabi.service.RateLimiterService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * HTTP REST endpoints with IP rate-limiting and input length guards.
 */
@Slf4j
@RestController
@RequiredArgsConstructor
public class ReportController {

    private final DiscordService discordService;
    private final RateLimiterService rateLimiter;

    @Value("${app.trust-proxy:false}")
    private boolean trustProxy;

    @GetMapping("/")
    public String health() {
        return "Ajnabi Server is Alive!";
    }

    @PostMapping("/api/report")
    public ResponseEntity<?> report(@RequestBody ReportRequest body, HttpServletRequest request) {
        String ip = request.getRemoteAddr();
        if (trustProxy) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                ip = forwarded.split(",")[0].trim();
            }
        }

        // Max 3 reports per 10 minutes per IP to prevent Discord webhook spam
        if (!rateLimiter.allow("report:" + ip, 3, 600_000L)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", "Too many reports. Please wait a few minutes."));
        }

        if (body.getTitle() == null || body.getTitle().isBlank()
                || body.getDescription() == null || body.getDescription().isBlank()
                || body.getType() == null || body.getType().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Missing fields"));
        }

        String safeType = body.getType().trim().substring(0, Math.min(40, body.getType().trim().length()));
        String safeTitle = body.getTitle().trim().substring(0, Math.min(120, body.getTitle().trim().length()));
        String safeDesc = body.getDescription().trim().substring(0, Math.min(1000, body.getDescription().trim().length()));
        String safeRoom = body.getRoomId() != null ? body.getRoomId().trim().substring(0, Math.min(80, body.getRoomId().trim().length())) : null;
        String safePartner = body.getPartnerId() != null ? body.getPartnerId().trim().substring(0, Math.min(80, body.getPartnerId().trim().length())) : null;

        try {
            discordService.sendReport(safeType, safeTitle, safeDesc, safeRoom, safePartner);
            log.info("Report submitted from {}: [{}] {}", ip, safeType, safeTitle);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            log.error("Failed to send Discord report", e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to send report"));
        }
    }
}
