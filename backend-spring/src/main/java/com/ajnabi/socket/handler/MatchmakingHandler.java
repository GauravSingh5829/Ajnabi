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

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
    private static final Set<String> VALID_GENDERS = Set.of("any", "male", "female", "other");

    private String sanitizeGender(Object raw) {
        if (raw == null) return "any";
        String g = raw.toString().trim().toLowerCase();
        return VALID_GENDERS.contains(g) ? g : "any";
    }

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

    private boolean isCompatible(ActiveUser me, ActiveUser partner, long waitMs) {
        // Mutual gender filter check (strictly honored — never silently bypassed)
        String myTarget = me.getTargetGender() != null ? me.getTargetGender() : "any";
        String pGender = partner.getGender() != null ? partner.getGender() : "any";
        if (!"any".equals(myTarget) && !myTarget.equals(pGender)) {
            return false;
        }
        String pTarget = partner.getTargetGender() != null ? partner.getTargetGender() : "any";
        String myGender = me.getGender() != null ? me.getGender() : "any";
        if (!"any".equals(pTarget) && !pTarget.equals(myGender)) {
            return false;
        }

        String myLang = me.getLang() != null ? me.getLang() : "any";
        String pLang = partner.getLang() != null ? partner.getLang() : "any";
        boolean langMatch = "any".equals(myLang) || "any".equals(pLang) || myLang.equals(pLang);
        if (!langMatch && waitMs < 10_000L) return false;

        if (waitMs < 6_000L) {
            String myDist = me.getMatchWith() != null ? me.getMatchWith() : "anywhere";
            String pDist = partner.getMatchWith() != null ? partner.getMatchWith() : "anywhere";
            String myCountry = me.getCountry() != null ? me.getCountry() : "GLOBAL";
            String pCountry = partner.getCountry() != null ? partner.getCountry() : "GLOBAL";

            if ("near".equals(myDist) && !myCountry.equals(pCountry) && !"GLOBAL".equals(myCountry) && !"GLOBAL".equals(pCountry)) {
                return false;
            }
            if ("far".equals(myDist) && myCountry.equals(pCountry) && !"GLOBAL".equals(myCountry)) {
                return false;
            }
            if ("near".equals(pDist) && !myCountry.equals(pCountry) && !"GLOBAL".equals(myCountry) && !"GLOBAL".equals(pCountry)) {
                return false;
            }
            if ("far".equals(pDist) && myCountry.equals(pCountry) && !"GLOBAL".equals(myCountry)) {
                return false;
            }
        }
        return true;
    }

    private int sharedVibesScore(ActiveUser me, ActiveUser partner) {
        if (me.getVibes() == null || partner.getVibes() == null) return 0;
        Set<String> mine = new HashSet<>(me.getVibes());
        int score = 0;
        for (String v : partner.getVibes()) {
            if (mine.contains(v)) score++;
        }
        return score;
    }

    public void register(SocketIOServer server) {

        // ── find_match ──────────────────────────────────────────────────────
        server.addEventListener("find_match", Object.class, (client, data, ack) -> {
            String myUserId = state.getUserIdBySocket(client.getSessionId());
            if (myUserId == null) return;
            if (!rateLimiter.allow("match:" + client.getSessionId(), 2, 3000L)) return;

            ActiveUser me = state.getUser(myUserId);
            if (me == null) return;

            // Update matchmaking preferences if provided
            if (data instanceof Map<?, ?> prefs) {
                if (prefs.get("lang") != null) me.setLang(prefs.get("lang").toString());
                if (prefs.get("matchWith") != null) me.setMatchWith(prefs.get("matchWith").toString());
                if (prefs.get("country") != null) me.setCountry(prefs.get("country").toString());
                if (prefs.get("myGender") != null) me.setGender(sanitizeGender(prefs.get("myGender")));
                if (prefs.get("targetGender") != null) me.setTargetGender(sanitizeGender(prefs.get("targetGender")));
                if (prefs.get("vibes") instanceof List<?> vList) {
                    List<String> cleanVibes = new ArrayList<>();
                    for (Object v : vList) {
                        if (v != null && cleanVibes.size() < 3) cleanVibes.add(v.toString());
                    }
                    me.setVibes(cleanVibes);
                }
            }
            if (me.getQueueJoinedAt() == 0L) {
                me.setQueueJoinedAt(System.currentTimeMillis());
            }

            leaveExistingCrowdRoom(server, client, myUserId, me.getName());
            leaveExistingDuoRoom(server, client, myUserId);

            try {
                // Remove self from queue first (idempotent)
                redis.opsForList().remove(WAITING_QUEUE, 0, myUserId);

                long now = System.currentTimeMillis();
                long myWaitMs = now - me.getQueueJoinedAt();
                List<String> skipped = new ArrayList<>();
                String bestPartnerId = null;
                SocketIOClient bestPartnerSocket = null;
                int bestScore = -1;

                String candidateId = redis.opsForList().rightPop(WAITING_QUEUE);
                int attempts = 0;

                while (candidateId != null && attempts < 25) {
                    if (candidateId.equals(myUserId)) {
                        candidateId = redis.opsForList().rightPop(WAITING_QUEUE);
                        continue;
                    }

                    ActiveUser partnerInfo = state.getUser(candidateId);
                    SocketIOClient partnerSocket = (partnerInfo != null)
                        ? server.getClient(UUID.fromString(partnerInfo.getSocketId()))
                        : null;
                    boolean isPartnerBusy = state.isInRoom(candidateId);

                    if (partnerSocket != null && !isPartnerBusy && "active".equals(partnerInfo.getStatus())) {
                        String iBlockedThem = redis.opsForValue().get("block:" + myUserId + ":" + candidateId);
                        String theyBlockedMe = redis.opsForValue().get("block:" + candidateId + ":" + myUserId);

                        if (iBlockedThem == null && theyBlockedMe == null) {
                            long partnerWaitMs = partnerInfo.getQueueJoinedAt() > 0 ? (now - partnerInfo.getQueueJoinedAt()) : 0L;
                            long effectiveWait = Math.max(myWaitMs, partnerWaitMs);

                            if (isCompatible(me, partnerInfo, effectiveWait)) {
                                int score = sharedVibesScore(me, partnerInfo);
                                if (score > bestScore) {
                                    if (bestPartnerId != null) skipped.add(bestPartnerId);
                                    bestScore = score;
                                    bestPartnerId = candidateId;
                                    bestPartnerSocket = partnerSocket;
                                    // Instant match if they share at least 1 vibe
                                    if (score > 0) break;
                                } else {
                                    skipped.add(candidateId);
                                }
                            } else {
                                skipped.add(candidateId);
                            }
                        } else {
                            skipped.add(candidateId);
                        }
                    }

                    attempts++;
                    candidateId = redis.opsForList().rightPop(WAITING_QUEUE);
                }

                // Restore any valid skipped candidates back to the queue
                for (String sId : skipped) {
                    redis.opsForList().leftPush(WAITING_QUEUE, sId);
                }

                if (bestPartnerId != null && bestPartnerSocket != null) {
                    me.setQueueJoinedAt(0L);
                    ActiveUser partnerInfo = state.getUser(bestPartnerId);
                    if (partnerInfo != null) partnerInfo.setQueueJoinedAt(0L);

                    String roomId = bestPartnerId + "-" + myUserId;
                    log.info("✅ MATCH FOUND (vibeScore={})! Pairing {} with {}", bestScore, myUserId, bestPartnerId);

                    bestPartnerSocket.joinRoom(roomId);
                    client.joinRoom(roomId);

                    state.setRoom(bestPartnerId, roomId);
                    state.setRoom(myUserId, roomId);

                    Map<String, String> payload = Map.of("roomId", roomId, "partnerId", bestPartnerId);
                    matchScheduler.schedule(() ->
                        server.getRoomOperations(roomId).sendEvent("match_found", payload),
                        100, TimeUnit.MILLISECONDS
                    );
                    return;
                }

                // No compatible partner yet — push self to queue and wait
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
            if (room.activePoll != null) {
                client.sendEvent("crowd_poll", room.activePoll.toMap());
            }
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
