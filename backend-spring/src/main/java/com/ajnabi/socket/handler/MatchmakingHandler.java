package com.ajnabi.socket.handler;

import com.corundumstudio.socketio.SocketIOClient;
import com.corundumstudio.socketio.SocketIOServer;
import com.ajnabi.model.ActiveUser;
import com.ajnabi.service.RateLimiterService;
import com.ajnabi.service.SessionStateService;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

/**
 * Handles matchmaking queue and user blocking.
 * Direct port of backend/socket/handlers/matchmaking.js
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MatchmakingHandler {

    private static final String WAITING_QUEUE = "waiting_queue";
    private static final int MAX_ATTEMPTS = 10;

    private final StringRedisTemplate redis;
    private final SessionStateService state;
    private final RateLimiterService rateLimiter;
    private final ScheduledExecutorService matchScheduler = Executors.newScheduledThreadPool(2);

    @PreDestroy
    public void shutdown() {
        matchScheduler.shutdownNow();
    }

    private void leaveExistingDuoRoom(SocketIOServer server, SocketIOClient client, String myUserId) {
        String existingRoomId = state.getRoom(myUserId);
        if (existingRoomId != null && !state.isCrowdRoom(existingRoomId)) {
            client.getNamespace().getRoomOperations(existingRoomId).sendEvent("partner_disconnected", client);
            client.leaveRoom(existingRoomId);
            state.removeRoom(myUserId);
            state.removeReactionState(existingRoomId);
            String partnerUserId = state.getPartnerUserId(existingRoomId, myUserId);
            if (partnerUserId != null) {
                state.removeRoom(partnerUserId);
                ActiveUser partner = state.getUser(partnerUserId);
                if (partner != null && partner.getDisconnectTimer() != null) {
                    partner.getDisconnectTimer().cancel(false);
                    state.removeUser(partnerUserId);
                }
            }
        }
    }

    private void leaveExistingCrowdRoom(SocketIOServer server, SocketIOClient client, String myUserId, String name) {
        SessionStateService.CrowdRoom prev = state.leaveCrowdRoom(myUserId);
        if (prev != null) {
            client.leaveRoom(prev.roomId);
            server.getRoomOperations(prev.roomId).sendEvent("crowd_members", Map.of(
                "roomId", prev.roomId,
                "members", prev.memberList()
            ));
            server.getRoomOperations(prev.roomId).sendEvent("crowd_system", name + " left the room");
        }
    }

    public void register(SocketIOServer server) {

        // ── find_match ──────────────────────────────────────────────────────
        server.addEventListener("find_match", Object.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;
            if (!rateLimiter.allow("match:" + client.getSessionId(), 2, 3000L)) return;

            ActiveUser me = state.getUser(myUserId);
            leaveExistingCrowdRoom(server, client, myUserId, me != null ? me.getName() : "Stranger");
            leaveExistingDuoRoom(server, client, myUserId);

            try {
                // Remove self from queue first (idempotent)
                redis.opsForList().remove(WAITING_QUEUE, 0, myUserId);

                String partnerUserId = redis.opsForList().rightPop(WAITING_QUEUE);
                int attempts = 0;

                while (partnerUserId != null) {
                    if (partnerUserId.equals(myUserId)) {
                        partnerUserId = redis.opsForList().rightPop(WAITING_QUEUE);
                        continue;
                    }

                    ActiveUser partnerInfo = state.getUser(partnerUserId);
                    SocketIOClient partnerSocket = (partnerInfo != null)
                        ? server.getClient(UUID.fromString(partnerInfo.getSocketId()))
                        : null;
                    boolean isPartnerBusy = state.isInRoom(partnerUserId);

                    if (partnerSocket != null && !isPartnerBusy
                            && "active".equals(partnerInfo.getStatus())) {

                        // Check blocks in both directions
                        String iBlockedThem = redis.opsForValue().get("block:" + myUserId + ":" + partnerUserId);
                        String theyBlockedMe = redis.opsForValue().get("block:" + partnerUserId + ":" + myUserId);

                        if (iBlockedThem == null && theyBlockedMe == null) {
                            // ✅ Valid match found
                            String roomId = partnerUserId + "-" + myUserId;
                            log.info("✅ MATCH FOUND! Pairing {} with {}", myUserId, partnerUserId);

                            // Join both clients to the room
                            partnerSocket.joinRoom(roomId);
                            client.joinRoom(roomId);

                            state.setRoom(partnerUserId, roomId);
                            state.setRoom(myUserId, roomId);

                            // Emit match_found non-blocking after 100ms so clients finish room join cleanly
                            Map<String, String> payload = Map.of("roomId", roomId, "partnerId", partnerUserId);
                            matchScheduler.schedule(() ->
                                server.getRoomOperations(roomId).sendEvent("match_found", payload),
                                100, TimeUnit.MILLISECONDS
                            );
                            return;
                        }
                    }

                    // Push valid-but-blocked partner back; skip invalid ones
                    if (partnerSocket != null && partnerInfo != null && "active".equals(partnerInfo.getStatus())) {
                        redis.opsForList().leftPush(WAITING_QUEUE, partnerUserId);
                    }

                    attempts++;
                    if (attempts >= MAX_ATTEMPTS) break;
                    partnerUserId = redis.opsForList().rightPop(WAITING_QUEUE);
                }

                // No partner found — push self to queue and wait
                redis.opsForList().leftPush(WAITING_QUEUE, myUserId);

            } catch (Exception e) {
                log.error("Error in find_match for {}: {}", myUserId, e.getMessage());
            }
        });

        // ── block_user ──────────────────────────────────────────────────────
        server.addEventListener("block_user", Map.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;

            String roomId = (String) data.get("roomId");
            String partnerId = (String) data.get("partnerId");
            if (roomId == null || partnerId == null || !client.getAllRooms().contains(roomId)) return;

            String actualPartner = state.getPartnerUserId(roomId, myUserId);
            if (!partnerId.equals(actualPartner)) return;

            // Store block for 10 minutes (600 seconds)
            redis.opsForValue().set("block:" + myUserId + ":" + partnerId, "1", 600, TimeUnit.SECONDS);

            // Notify partner they've been disconnected
            client.getNamespace().getRoomOperations(roomId).sendEvent("partner_disconnected");

            client.leaveRoom(roomId);
            state.removeRoom(myUserId);
            state.removeRoom(partnerId);
            state.removeReactionState(roomId);

            ActiveUser partner = state.getUser(partnerId);
            if (partner != null && partner.getDisconnectTimer() != null) {
                partner.getDisconnectTimer().cancel(false);
                state.removeUser(partnerId);
            }

            log.info("🚫 {} blocked {}", myUserId, partnerId);
        });

        // ── join_crowd (5-person room by category or country) ────────────────
        server.addEventListener("join_crowd", Map.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;
            if (!rateLimiter.allow("crowd:" + client.getSessionId(), 2, 3000L)) return;

            String roomKey = data.get("roomKey") != null ? data.get("roomKey").toString().trim() : "";
            if (roomKey.isEmpty()) return;

            String rawName = data.get("name") != null ? data.get("name").toString() : "Stranger";
            String name = state.sanitizeName(rawName);
            Object toon = data.get("toon");
            String country = data.get("country") != null ? data.get("country").toString().trim() : "";
            String excludeRoomId = data.get("excludeRoomId") != null ? data.get("excludeRoomId").toString().trim() : null;

            // Leave any previous 1:1 or crowd room cleanly
            leaveExistingDuoRoom(server, client, myUserId);
            leaveExistingCrowdRoom(server, client, myUserId, name);

            SessionStateService.CrowdRoom room = state.joinOrCreateCrowdRoom(roomKey, myUserId, name, toon, country, excludeRoomId);
            client.joinRoom(room.roomId);
            log.info("👥 {} ({}) joined 5-room {} [key={}]", name, myUserId, room.roomId, roomKey);

            var members = room.memberList();
            client.sendEvent("crowd_joined", Map.of(
                "roomId", room.roomId,
                "roomKey", room.roomKey,
                "members", members
            ));
            client.getNamespace().getRoomOperations(room.roomId).sendEvent("crowd_members", client, Map.of(
                "roomId", room.roomId,
                "members", members
            ));
            client.getNamespace().getRoomOperations(room.roomId).sendEvent("crowd_system", client, name + " joined the room");
        });

        // ── leave_crowd ──────────────────────────────────────────────────────
        server.addEventListener("leave_crowd", Map.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;

            ActiveUser user = state.getUser(myUserId);
            String name = user != null ? user.getName() : "Stranger";
            SessionStateService.CrowdRoom room = state.leaveCrowdRoom(myUserId);
            if (room != null) {
                client.leaveRoom(room.roomId);
                server.getRoomOperations(room.roomId).sendEvent("crowd_members", Map.of(
                    "roomId", room.roomId,
                    "members", room.memberList()
                ));
                server.getRoomOperations(room.roomId).sendEvent("crowd_system", name + " left the room");
            }
        });
    }
}
