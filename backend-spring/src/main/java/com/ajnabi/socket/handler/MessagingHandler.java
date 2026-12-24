package com.ajnabi.socket.handler;

import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.ajnabi.model.ActiveUser;
import com.ajnabi.service.RateLimiterService;
import com.ajnabi.service.SessionStateService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Handles all chat and presence events.
 * Direct port of backend/socket/handlers/messaging.js
 *
 * NOTE: netty-socketio 2.0.x BroadcastOperations API:
 *   sendEvent(name, excludedClient, data...) — sends to room EXCEPT excludedClient
 *   sendEvent(name, data...)                 — sends to ALL in room
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MessagingHandler {

    private static final Set<String> ALLOWED_REACTIONS = Set.of(
        "❤️", "😂", "🔥", "👍", "😮",
        "😢", "👏", "🎉", "💯", "🙏",
        "😍", "🤯", "😎", "🤣", "🥳",
        "🤝", "💀", "👀", "🙌", "✨",
        "🤡", "🥶", "😈", "🤔", "🫡",
        "😭", "😡", "🤩", "🫶", "⚡"
    );

    private static final List<String> REVEAL_PROMPTS = List.of(
        "What's an unpopular opinion you genuinely believe?",
        "What's the weirdest dream you still remember?",
        "If you could relive one single day of your life, which one?",
        "What's a secret talent or oddly specific skill you have?",
        "What's the most chaotic impulsive thing you've ever done?",
        "What's a movie, song, or game you wish you could experience for the first time again?",
        "What's one rule you wish everyone in the world followed?",
        "What's your biggest green flag and biggest red flag?",
        "If you had to live inside one fictional universe, which one?",
        "What's something small that instantly makes your whole day better?"
    );

    private final SessionStateService state;
    private final RateLimiterService rateLimiter;

    private String sanitizeText(String raw, int maxLen) {
        if (raw == null) return "";
        String cleaned = raw.replaceAll("[\\p{Cntrl}&&[^\n\t]]", "").trim();
        if (cleaned.length() > maxLen) cleaned = cleaned.substring(0, maxLen);
        return cleaned;
    }

    private boolean isInRoom(SocketIOClient client, String roomId) {
        return roomId != null && !roomId.isBlank() && client.getAllRooms().contains(roomId);
    }

    public void register(SocketIOServer server) {

        // ── send_name ────────────────────────────────────────────────────────
        server.addEventListener("send_name", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("name:" + client.getSessionId(), 3, 5000L)) return;
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;

            String name   = (String) data.get("name");
            String finalName = state.sanitizeName(name);
            Object toon = data.get("toon");
            // Send name + custom toon to partner only (exclude sender)
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("receive_name", client, Map.of(
                    "name", finalName,
                    "toon", toon != null ? toon : Map.of()
                ));
        });

        // ── send_message ─────────────────────────────────────────────────────
        server.addEventListener("send_message", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("msg:" + client.getSessionId(), 6, 4000L)) return;

            String roomId = (String) data.get("roomId");

            if (!isInRoom(client, roomId)) {
                client.sendEvent("connection_dead");
                return;
            }

            Object message = data.get("message");
            if (message instanceof Map<?, ?> m && m.get("text") != null) {
                String safeText = sanitizeText(m.get("text").toString(), 500);
                if (safeText.isEmpty()) return;
                String msgId = m.get("id") != null ? sanitizeText(m.get("id").toString(), 40) : "";
                Object replyObj = m.get("replyTo");
                if (replyObj instanceof Map<?, ?> rm && rm.get("text") != null) {
                    String safeReplyText = sanitizeText(rm.get("text").toString(), 200);
                    String rawSender = rm.get("sender") != null ? rm.get("sender").toString() : "stranger";
                    String safeSender = "me".equals(rawSender) ? "me" : "stranger";
                    message = Map.of("id", msgId, "text", safeText, "replyTo", Map.of("text", safeReplyText, "sender", safeSender));
                } else {
                    message = Map.of("id", msgId, "text", safeText);
                }
            }
            // Relay message to partner only
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("receive_message", client, message);
        });

        // ── crowd_message (5-person room chat) ───────────────────────────────
        server.addEventListener("crowd_message", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("msg:" + client.getSessionId(), 6, 4000L)) return;

            String roomId = (String) data.get("roomId");
            if (roomId == null || !client.getAllRooms().contains(roomId)) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            String text = sanitizeText(data.get("text") != null ? data.get("text").toString() : "", 500);
            if (text.isEmpty()) return;
            String msgId = data.get("id") != null ? sanitizeText(data.get("id").toString(), 40) : "";

            String name = state.sanitizeName(data.get("name") != null ? data.get("name").toString() : "Stranger");
            Object toon = data.get("toon");
            String country = sanitizeText(data.get("country") != null ? data.get("country").toString() : "", 8);

            client.getNamespace().getRoomOperations(roomId).sendEvent("crowd_message", client, Map.of(
                "id", msgId,
                "senderId", myUserId != null ? myUserId : "",
                "name", name,
                "toon", toon != null ? toon : Map.of(),
                "country", country,
                "text", text
            ));
        });

        // ── react_message (emoji reactions in 1:1 & Crowd Rooms) ─────────────
        server.addEventListener("react_message", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("react:" + client.getSessionId(), 8, 4000L)) return;
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;

            String msgId = data.get("msgId") != null ? sanitizeText(data.get("msgId").toString(), 40) : "";
            String emoji = data.get("emoji") != null ? data.get("emoji").toString().trim() : "";
            if (msgId.isEmpty() || !ALLOWED_REACTIONS.contains(emoji)) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            server.getRoomOperations(roomId).sendEvent("message_reaction", Map.of(
                "msgId", msgId,
                "emoji", emoji,
                "userId", myUserId != null ? myUserId : client.getSessionId().toString()
            ));
        });

        // ── create_poll (5-person Crowd Room live polls) ─────────────────────
        server.addEventListener("create_poll", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("poll:" + client.getSessionId(), 2, 5000L)) {
                client.sendEvent("poll_error", "Please wait a moment before creating another poll.");
                return;
            }
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId) || !state.isCrowdRoom(roomId)) {
                log.warn("Rejected create_poll from {} for room {}", client.getSessionId(), roomId);
                client.sendEvent("poll_error", "Polls are only available inside a 5-person room.");
                return;
            }

            SessionStateService.CrowdRoom room = state.getCrowdRoom(roomId);
            if (room == null) return;

            String question = sanitizeText(data.get("question") != null ? data.get("question").toString() : "", 120);
            String optionA = sanitizeText(data.get("optionA") != null ? data.get("optionA").toString() : "", 50);
            String optionB = sanitizeText(data.get("optionB") != null ? data.get("optionB").toString() : "", 50);
            if (question.isEmpty() || optionA.isEmpty() || optionB.isEmpty()) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            ActiveUser u = myUserId != null ? state.getUser(myUserId) : null;
            String creator = u != null ? u.getName() : "Stranger";

            room.activePoll = new SessionStateService.CrowdPoll(
                "poll_" + UUID.randomUUID().toString().substring(0, 8),
                question, optionA, optionB, creator
            );
            log.info("📊 Poll created in {} by {}: {}", roomId, creator, question);
            server.getRoomOperations(roomId).sendEvent("crowd_poll", room.activePoll.toMap());
        });

        // ── vote_poll (5-person Crowd Room poll voting) ──────────────────────
        server.addEventListener("vote_poll", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("vote:" + client.getSessionId(), 5, 3000L)) return;
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId) || !state.isCrowdRoom(roomId)) return;

            SessionStateService.CrowdRoom room = state.getCrowdRoom(roomId);
            if (room == null || room.activePoll == null) return;

            String pollId = data.get("pollId") != null ? data.get("pollId").toString() : "";
            String choice = data.get("choice") != null ? data.get("choice").toString() : "";
            if (!room.activePoll.id.equals(pollId) || (!"A".equals(choice) && !"B".equals(choice))) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;

            room.activePoll.votes.put(myUserId, choice);
            server.getRoomOperations(roomId).sendEvent("crowd_poll", room.activePoll.toMap());
        });

        // ── draw_card (Reveal Together Question Cards — 1:1 & Crowd Rooms) ──
        server.addEventListener("draw_card", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("card:" + client.getSessionId(), 2, 5000L)) return;
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            ActiveUser u = myUserId != null ? state.getUser(myUserId) : null;
            String creator = u != null ? u.getName() : "Stranger";

            String prompt = REVEAL_PROMPTS.get(ThreadLocalRandom.current().nextInt(REVEAL_PROMPTS.size()));
            SessionStateService.RevealCard card = new SessionStateService.RevealCard(
                "card_" + UUID.randomUUID().toString().substring(0, 8), prompt, creator
            );
            state.setRevealCard(roomId, card);
            int totalMembers = Math.max(1, server.getRoomOperations(roomId).getClients().size());
            log.info("🃏 Reveal card drawn in {} by {}", roomId, creator);
            server.getRoomOperations(roomId).sendEvent("reveal_card", card.toMap(totalMembers));
        });

        // ── submit_card (Hidden until all submit, then revealed together!) ───
        server.addEventListener("submit_card", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("card_sub:" + client.getSessionId(), 4, 4000L)) return;
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;

            SessionStateService.RevealCard card = state.getRevealCard(roomId);
            if (card == null || card.revealed) return;

            String cardId = data.get("cardId") != null ? data.get("cardId").toString() : "";
            String answer = sanitizeText(data.get("answer") != null ? data.get("answer").toString() : "", 240);
            if (!card.id.equals(cardId) || answer.isEmpty()) return;

            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;
            ActiveUser u = state.getUser(myUserId);
            String name = u != null ? u.getName() : "Stranger";

            card.answers.put(myUserId, answer);
            card.names.put(myUserId, name);

            int totalMembers = Math.max(1, server.getRoomOperations(roomId).getClients().size());
            if (card.answers.size() >= totalMembers) {
                card.revealed = true;
            }
            server.getRoomOperations(roomId).sendEvent("reveal_card", card.toMap(totalMembers));
        });

        // ── force_reveal_card (flip answers open early) ──────────────────────
        server.addEventListener("force_reveal_card", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;

            SessionStateService.RevealCard card = state.getRevealCard(roomId);
            if (card == null || card.revealed || card.answers.isEmpty()) return;

            card.revealed = true;
            int totalMembers = Math.max(1, server.getRoomOperations(roomId).getClients().size());
            server.getRoomOperations(roomId).sendEvent("reveal_card", card.toMap(totalMembers));
        });

        // ── close_card ───────────────────────────────────────────────────────
        server.addEventListener("close_card", Map.class, (client, data, ack) -> {
            String roomId = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            state.removeRevealCard(roomId);
            server.getRoomOperations(roomId).sendEvent("reveal_card_closed");
        });

        // ── typing ───────────────────────────────────────────────────────────
        server.addEventListener("typing", Map.class, (client, data, ack) -> {
            if (!rateLimiter.allow("typing:" + client.getSessionId(), 10, 3000L)) return;
            String roomId    = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            Boolean isTyping = (Boolean) data.get("isTyping");
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("display_typing", client, Boolean.TRUE.equals(isTyping));
        });

        // ── user_status_change ───────────────────────────────────────────────
        server.addEventListener("user_status_change", Map.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;

            String newStatus = (String) data.get("status");
            ActiveUser user = state.getUser(myUserId);
            if (user != null) {
                user.setStatus(newStatus);
                String roomId = state.getRoom(myUserId);
                if (roomId != null) {
                    client.getNamespace().getRoomOperations(roomId)
                        .sendEvent("partner_status_change", client, Map.of("status", newStatus));
                }
            }
        });

        // ── leave_room ───────────────────────────────────────────────────────
        server.addEventListener("leave_room", Map.class, (client, data, ack) -> {
            String roomId   = (String) data.get("roomId");
            if (!isInRoom(client, roomId)) return;
            String myUserId = state.getUserIdBySocket(client.getSessionId());

            // Tell partner the chat is permanently over
            client.getNamespace().getRoomOperations(roomId)
                .sendEvent("partner_disconnected", client);

            client.leaveRoom(roomId);

            if (myUserId != null) {
                state.removeRoom(myUserId);
                state.removeReactionState(roomId);

                String partnerUserId = state.getPartnerUserId(roomId, myUserId);
                if (partnerUserId != null) {
                    state.removeRoom(partnerUserId);
                    ActiveUser partner = state.getUser(partnerUserId);
                    if (partner != null && partner.getDisconnectTimer() != null) {
                        partner.getDisconnectTimer().cancel(false);
                        state.removeUser(partnerUserId);
                    }
                }
            }
        });
    }
}
