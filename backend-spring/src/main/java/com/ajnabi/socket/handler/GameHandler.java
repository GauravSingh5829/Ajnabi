package com.ajnabi.socket.handler;

import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.ajnabi.model.ReactionState;
import com.ajnabi.service.RateLimiterService;
import com.ajnabi.service.SessionStateService;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.TimeUnit;

/**
 * Handles all multiplayer game events.
 * Direct port of backend/socket/handlers/game.js
 *
 * NOTE: netty-socketio 2.0.x BroadcastOperations API:
 *   sendEvent(name, excludedClient, data...) — sends to room EXCEPT excludedClient
 *   sendEvent(name, data...)                 — sends to ALL in room
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GameHandler {

    private static final List<String> TYPING_PROMPTS = List.of(
        "two strangers walk into an ajnabi room and start a chess duel",
        "the quick pixel frog hops across the dotted paper arcade",
        "zero profiles zero logs just fast fingers and good vibes",
        "tap fast play smart and watch your opponent race the bar",
        "bright lime buttons click cleanly under midnight neon lights",
        "every keystroke counts when you are racing a stranger live",
        "tiny pixel creatures wander freely across the glowing screen",
        "connect four in a row before your rival spots the trap"
    );

    private final SessionStateService state;
    private final RateLimiterService rateLimiter;
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2);

    private boolean isInRoom(SocketIOClient client, String roomId) {
        return roomId != null && !roomId.isBlank() && client.getAllRooms().contains(roomId);
    }

    @PreDestroy
    public void shutdown() {
        scheduler.shutdownNow();
    }

    public void register(SocketIOServer server) {

        // ── request_game ────────────────────────────────────────────────────
        server.addEventListener("request_game", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("game_req:" + client.getSessionId(), 3, 5000L)) return;
            String roomId   = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            String gameType = (String) data.get("gameType");
            // Send to everyone in room EXCEPT sender
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("game_requested", client, gameType);
        });

        // ── accept_game ─────────────────────────────────────────────────────
        server.addEventListener("accept_game", Map.class, (client, data, ack) -> {
            String roomId   = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            String gameType = (String) data.get("gameType");
            if (gameType == null || gameType.isBlank()) return;

            state.removeReactionState(roomId);

            if ("guessnumber".equals(gameType)) {
                int secret = ThreadLocalRandom.current().nextInt(1, 101);
                String firstTurn = ThreadLocalRandom.current().nextBoolean() ? "X" : "O";
                state.setGuessSecret(roomId, secret);
                server.getRoomOperations(roomId).sendEvent("game_start", Map.of(
                    "gameType", gameType,
                    "starterId", client.getSessionId().toString(),
                    "firstTurn", firstTurn
                ));
                return;
            }

            if ("typing".equals(gameType)) {
                String prompt = TYPING_PROMPTS.get(ThreadLocalRandom.current().nextInt(TYPING_PROMPTS.size()));
                state.setTypingState(roomId, new SessionStateService.TypingState(System.currentTimeMillis(), prompt.length()));
                server.getRoomOperations(roomId).sendEvent("game_start", Map.of(
                    "gameType", gameType,
                    "starterId", client.getSessionId().toString(),
                    "prompt", prompt
                ));
                return;
            }

            if ("twotruths".equals(gameType)) {
                String authorSymbol = ThreadLocalRandom.current().nextBoolean() ? "X" : "O";
                server.getRoomOperations(roomId).sendEvent("game_start", Map.of(
                    "gameType", gameType,
                    "starterId", client.getSessionId().toString(),
                    "authorSymbol", authorSymbol
                ));
                return;
            }

            Map<String, String> payload = Map.of(
                "gameType", gameType,
                "starterId", client.getSessionId().toString()
            );
            // Send game_start to EVERYONE in room (including sender)
            server.getRoomOperations(roomId).sendEvent("game_start", payload);

            if ("reaction".equals(gameType)) {
                ReactionState rs = new ReactionState(false, 0L, false);
                state.setReactionState(roomId, rs);

                long delayMs = ThreadLocalRandom.current().nextLong(2000L, 5501L);
                ScheduledFuture<?> task = scheduler.schedule(() -> {
                    if (server.getRoomOperations(roomId).getClients().isEmpty() || rs.isWinnerDeclared()) return;
                    rs.setActive(true);
                    rs.setStartTime(System.currentTimeMillis());
                    server.getRoomOperations(roomId).sendEvent("reaction_green_light", rs.getStartTime());
                    log.info("⚡ Reaction green light fired for room {} after {}ms", roomId, delayMs);
                }, delayMs, TimeUnit.MILLISECONDS);
                rs.setGreenLightTask(task);
            }
        });

        // ── decline_game ─────────────────────────────────────────────────────
        server.addEventListener("decline_game", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("game_declined", client);
        });

        // ── make_move ────────────────────────────────────────────────────────
        server.addEventListener("make_move", Map.class, (client, data, ack) -> {
            String roomId   = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            String gameType = (String) data.get("gameType");

            // Tug of War allows fast tapping (up to 20/sec); other games max 10 per 2s
            int maxMoves = "tugofwar".equals(gameType) ? 20 : 10;
            long windowMs = "tugofwar".equals(gameType) ? 1000L : 2000L;
            if (!rateLimiter.allow("move:" + client.getSessionId(), maxMoves, windowMs)) return;

            if ("reaction".equals(gameType)) {
                ReactionState rs = state.getReactionState(roomId);
                if (rs == null || rs.isWinnerDeclared()) return;

                rs.setWinnerDeclared(true);
                if (rs.getGreenLightTask() != null) rs.getGreenLightTask().cancel(false);

                if (!rs.isActive()) {
                    // False start — opponent wins automatically
                    String winnerId = server.getRoomOperations(roomId).getClients().stream()
                        .filter(c -> !c.getSessionId().equals(client.getSessionId()))
                        .map(c -> c.getSessionId().toString())
                        .findFirst()
                        .orElse("");
                    server.getRoomOperations(roomId).sendEvent("reaction_result", Map.of(
                        "winnerId", winnerId,
                        "time", 0,
                        "falseStart", true
                    ));
                    state.removeReactionState(roomId);
                    return;
                }

                long reactionTime = System.currentTimeMillis() - rs.getStartTime();
                server.getRoomOperations(roomId).sendEvent("reaction_result", Map.of(
                    "winnerId", client.getSessionId().toString(),
                    "time", reactionTime,
                    "falseStart", false
                ));
                state.removeReactionState(roomId);
                log.info("🏆 Reaction winner in room {}: {}ms", roomId, reactionTime);
                return;
            }

            Object index     = data.get("index");
            Object symbol    = data.get("symbol");
            Object extraData = data.get("extraData");

            if ("guessnumber".equals(gameType) && extraData instanceof Map<?, ?> ed && ed.get("guess") instanceof Number gNum) {
                Integer secret = state.getGuessSecret(roomId);
                if (secret == null) return;
                int guess = gNum.intValue();
                if (guess < 1 || guess > 100) return;

                int diff = Math.abs(guess - secret);
                String hint = diff == 0 ? "exact"
                    : diff <= 5 ? "scorching"
                    : diff <= 15 ? "warm"
                    : diff <= 30 ? "cool"
                    : "freezing";
                if (diff == 0) state.removeGuessSecret(roomId);

                server.getRoomOperations(roomId).sendEvent("receive_move", Map.of(
                    "index", 0,
                    "symbol", symbol != null ? symbol : "",
                    "extraData", Map.of(
                        "game", "guessnumber",
                        "guess", guess,
                        "hint", hint,
                        "won", diff == 0
                    )
                ));
                return;
            }

            if ("typing".equals(gameType) && extraData instanceof Map<?, ?> ed && Boolean.TRUE.equals(ed.get("done"))) {
                SessionStateService.TypingState ts = state.getTypingState(roomId);
                if (ts == null) return;
                long elapsedMs = System.currentTimeMillis() - ts.startTime();
                if (elapsedMs < 800L) return; // Reject impossible bot speeds
                int wpm = (int) Math.round((ts.promptLength() / 5.0) / (elapsedMs / 60000.0));
                state.removeTypingState(roomId);

                server.getRoomOperations(roomId).sendEvent("receive_move", Map.of(
                    "index", 0,
                    "symbol", symbol != null ? symbol : "",
                    "extraData", Map.of(
                        "game", "typing",
                        "wpm", wpm,
                        "pct", 100,
                        "done", true
                    )
                ));
                return;
            }

            if ("twotruths".equals(gameType) && extraData instanceof Map<?, ?> ed) {
                String phase = ed.get("phase") != null ? ed.get("phase").toString() : "";
                if ("submit".equals(phase) && ed.get("statements") instanceof List<?> rawList && ed.get("lieIndex") instanceof Number lieNum) {
                    if (rawList.size() != 3) return;
                    List<String> clean = new java.util.ArrayList<>();
                    for (Object o : rawList) {
                        String s = o != null ? o.toString().replaceAll("[\\p{Cntrl}&&[^\n\t]]", "").trim() : "";
                        if (s.isEmpty()) return;
                        if (s.length() > 120) s = s.substring(0, 120);
                        clean.add(s);
                    }
                    int lieIndex = lieNum.intValue();
                    if (lieIndex < 0 || lieIndex > 2) return;
                    String authorSym = symbol != null ? symbol.toString() : "X";
                    state.setTwoTruthsState(roomId, new SessionStateService.TwoTruthsState(authorSym, clean, lieIndex));

                    // Broadcast statements ONLY — lieIndex stays secret on the server!
                    server.getRoomOperations(roomId).sendEvent("receive_move", Map.of(
                        "index", 0,
                        "symbol", authorSym,
                        "extraData", Map.of(
                            "game", "twotruths",
                            "phase", "submitted",
                            "authorSymbol", authorSym,
                            "statements", clean
                        )
                    ));
                    return;
                }
                if ("guess".equals(phase) && ed.get("guessIndex") instanceof Number gNum) {
                    SessionStateService.TwoTruthsState tts = state.getTwoTruthsState(roomId);
                    if (tts == null) return;
                    int guessIndex = gNum.intValue();
                    if (guessIndex < 0 || guessIndex > 2) return;
                    String guesserSym = symbol != null ? symbol.toString() : "O";
                    if (guesserSym.equals(tts.authorSymbol())) return; // Author can't guess own lie

                    boolean correct = guessIndex == tts.lieIndex();
                    String winnerSym = correct ? guesserSym : tts.authorSymbol();
                    state.removeTwoTruthsState(roomId);

                    server.getRoomOperations(roomId).sendEvent("receive_move", Map.of(
                        "index", 0,
                        "symbol", guesserSym,
                        "extraData", Map.of(
                            "game", "twotruths",
                            "phase", "result",
                            "guessIndex", guessIndex,
                            "lieIndex", tts.lieIndex(),
                            "guesserCorrect", correct,
                            "winnerSymbol", winnerSym
                        )
                    ));
                    return;
                }
                return;
            }

            // All other games — relay move to partner only (exclude sender)
            Map<String, Object> movePayload = Map.of(
                "index",     index     != null ? index     : 0,
                "symbol",    symbol    != null ? symbol    : "",
                "extraData", extraData != null ? extraData : Map.of()
            );

            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("receive_move", client, movePayload);
        });

        // ── offer_draw ───────────────────────────────────────────────────────
        server.addEventListener("offer_draw", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("draw_offered", client);
        });

        // ── decline_draw ─────────────────────────────────────────────────────
        server.addEventListener("decline_draw", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("draw_declined", client);
        });

        // ── accept_draw ──────────────────────────────────────────────────────
        server.addEventListener("accept_draw", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            server.getRoomOperations(roomId).sendEvent("draw_accepted");
        });
    }
}
