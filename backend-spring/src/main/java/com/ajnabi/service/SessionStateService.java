package com.ajnabi.service;

import com.ajnabi.model.ActiveUser;
import com.ajnabi.model.ReactionState;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe singleton service holding all in-memory session state.
 *
 * Mirrors the four JS objects from socket/index.js:
 *   activeUsers{}    → userId → ActiveUser
 *   socketUserMap{}  → socket.id (UUID) → userId
 *   userRooms{}      → userId → roomId
 *   reactionState{}  → roomId → ReactionState
 *
 * ConcurrentHashMap is used for all maps because multiple socket event
 * threads can read/write simultaneously in netty-socketio.
 */
@Service
public class SessionStateService {

    @Value("${app.admin-key:}")
    private String adminKey;

    /** Sanitizes a user's display name and resolves the env-configured admin badge. */
    public String sanitizeName(String name) {
        if (name == null || name.isBlank()) return "Stranger";
        String trimmed = name.trim();
        if (trimmed.length() > 24) trimmed = trimmed.substring(0, 24);
        if (adminKey != null && !adminKey.isBlank() && trimmed.equals(adminKey)) {
            return "👑 Admin";
        }
        String lower = trimmed.toLowerCase();
        if (lower.contains("admin") || lower.contains("system") || lower.contains("mod")) {
            return "Imposter 😏";
        }
        return trimmed;
    }

    // userId → session data
    private final ConcurrentHashMap<String, ActiveUser> activeUsers = new ConcurrentHashMap<>();

    // socket UUID → userId
    private final ConcurrentHashMap<UUID, String> socketUserMap = new ConcurrentHashMap<>();

    // userId → roomId
    private final ConcurrentHashMap<String, String> userRooms = new ConcurrentHashMap<>();

    // roomId → reaction game state
    private final ConcurrentHashMap<String, ReactionState> reactionStates = new ConcurrentHashMap<>();

    // roomId → guess the number secret (1..100)
    private final ConcurrentHashMap<String, Integer> guessSecrets = new ConcurrentHashMap<>();

    // roomId → typing race start timestamp (ms) & prompt length
    public record TypingState(long startTime, int promptLength) {}
    private final ConcurrentHashMap<String, TypingState> typingStates = new ConcurrentHashMap<>();

    // roomId → 2 Truths & a Lie server-authoritative state (lieIndex never leaves server before guess)
    public record TwoTruthsState(String authorSymbol, List<String> statements, int lieIndex) {}
    private final ConcurrentHashMap<String, TwoTruthsState> twoTruthsStates = new ConcurrentHashMap<>();

    // roomId → Reveal Together question card state (answers hidden until all submit or force-reveal)
    public static class RevealCard {
        public final String id;
        public final String prompt;
        public final String createdBy;
        public final Map<String, String> answers = new ConcurrentHashMap<>(); // userId -> answer
        public final Map<String, String> names = new ConcurrentHashMap<>();   // userId -> displayName
        public volatile boolean revealed = false;

        public RevealCard(String id, String prompt, String createdBy) {
            this.id = id;
            this.prompt = prompt;
            this.createdBy = createdBy;
        }

        public Map<String, Object> toMap(int totalMembers) {
            List<Map<String, String>> revealedList = new ArrayList<>();
            if (revealed) {
                for (Map.Entry<String, String> e : answers.entrySet()) {
                    revealedList.add(Map.of(
                        "userId", e.getKey(),
                        "name", names.getOrDefault(e.getKey(), "Stranger"),
                        "answer", e.getValue()
                    ));
                }
            }
            return Map.of(
                "id", id,
                "prompt", prompt,
                "createdBy", createdBy,
                "submittedCount", answers.size(),
                "submittedUserIds", new ArrayList<>(answers.keySet()),
                "totalMembers", Math.max(1, totalMembers),
                "revealed", revealed,
                "answers", revealedList
            );
        }
    }
    private final ConcurrentHashMap<String, RevealCard> revealCards = new ConcurrentHashMap<>();

    // 5-person crowd rooms (assigned strictly by category/vibe or country)
    private final ConcurrentHashMap<String, CrowdRoom> crowdRooms = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, List<CrowdRoom>> crowdRoomsByKey = new ConcurrentHashMap<>();

    public static class CrowdMember {
        public final String userId;
        public final String name;
        public final Object toon;
        public final String country;

        public CrowdMember(String userId, String name, Object toon, String country) {
            this.userId = userId;
            this.name = name;
            this.toon = toon;
            this.country = country;
        }

        public Map<String, Object> toMap() {
            return Map.of(
                "userId", userId,
                "name", name != null ? name : "Stranger",
                "toon", toon != null ? toon : Map.of(),
                "country", country != null ? country : ""
            );
        }
    }

    public static class CrowdPoll {
        public final String id;
        public final String question;
        public final String optionA;
        public final String optionB;
        public final String createdBy;
        public final Map<String, String> votes = new ConcurrentHashMap<>();

        public CrowdPoll(String id, String question, String optionA, String optionB, String createdBy) {
            this.id = id;
            this.question = question;
            this.optionA = optionA;
            this.optionB = optionB;
            this.createdBy = createdBy;
        }

        public Map<String, Object> toMap() {
            int countA = 0;
            int countB = 0;
            for (String v : votes.values()) {
                if ("A".equals(v)) countA++;
                else if ("B".equals(v)) countB++;
            }
            return Map.of(
                "id", id,
                "question", question,
                "optionA", optionA,
                "optionB", optionB,
                "createdBy", createdBy,
                "counts", Map.of("A", countA, "B", countB),
                "total", countA + countB
            );
        }
    }

    public static class CrowdRoom {
        public final String roomId;
        public final String roomKey;
        public final LinkedHashMap<String, CrowdMember> members = new LinkedHashMap<>();
        public volatile CrowdPoll activePoll = null;

        public CrowdRoom(String roomId, String roomKey) {
            this.roomId = roomId;
            this.roomKey = roomKey;
        }

        public synchronized List<Map<String, Object>> memberList() {
            List<Map<String, Object>> list = new ArrayList<>();
            for (CrowdMember m : members.values()) {
                list.add(m.toMap());
            }
            return list;
        }
    }

    public boolean isCrowdRoom(String roomId) {
        return roomId != null && roomId.startsWith("crowd_");
    }

    public CrowdRoom getCrowdRoom(String roomId) {
        return roomId != null ? crowdRooms.get(roomId) : null;
    }

    /** Returns live member counts per crowd roomKey (e.g., "vibe:gaming" -> 4). */
    public Map<String, Integer> getCrowdRoomCounts() {
        Map<String, Integer> counts = new HashMap<>();
        for (CrowdRoom r : crowdRooms.values()) {
            int size;
            synchronized (r) {
                size = r.members.size();
            }
            if (size > 0) {
                counts.merge(r.roomKey, size, Integer::sum);
            }
        }
        return counts;
    }

    public CrowdRoom joinOrCreateCrowdRoom(String roomKey, String userId, String name, Object toon, String country, String excludeRoomId) {
        List<CrowdRoom> bucket = crowdRoomsByKey.computeIfAbsent(roomKey, k -> new ArrayList<>());
        synchronized (bucket) {
            CrowdRoom target = null;
            for (CrowdRoom r : bucket) {
                if (excludeRoomId != null && r.roomId.equals(excludeRoomId)) continue;
                synchronized (r) {
                    if (r.members.size() < 5 && !r.members.containsKey(userId)) {
                        target = r;
                        break;
                    }
                }
            }
            if (target == null) {
                String newId = "crowd_" + UUID.randomUUID().toString().substring(0, 8);
                target = new CrowdRoom(newId, roomKey);
                bucket.add(target);
                crowdRooms.put(newId, target);
            }
            synchronized (target) {
                target.members.put(userId, new CrowdMember(userId, name, toon, country));
            }
            userRooms.put(userId, target.roomId);
            return target;
        }
    }

    public CrowdRoom leaveCrowdRoom(String userId) {
        String roomId = userRooms.get(userId);
        if (!isCrowdRoom(roomId)) return null;
        userRooms.remove(userId);
        CrowdRoom room = crowdRooms.get(roomId);
        if (room == null) return null;
        boolean empty;
        synchronized (room) {
            room.members.remove(userId);
            empty = room.members.isEmpty();
        }
        if (empty) {
            crowdRooms.remove(roomId);
            List<CrowdRoom> bucket = crowdRoomsByKey.get(room.roomKey);
            if (bucket != null) {
                synchronized (bucket) {
                    bucket.remove(room);
                }
            }
        }
        return room;
    }

    // ─── activeUsers ──────────────────────────────────────────────────────────

    public void putUser(String userId, ActiveUser user) {
        activeUsers.put(userId, user);
    }

    public ActiveUser getUser(String userId) {
        return activeUsers.get(userId);
    }

    public void removeUser(String userId) {
        activeUsers.remove(userId);
    }

    public boolean hasUser(String userId) {
        return activeUsers.containsKey(userId);
    }

    // ─── socketUserMap ────────────────────────────────────────────────────────

    public void mapSocket(UUID socketId, String userId) {
        socketUserMap.put(socketId, userId);
    }

    public String getUserIdBySocket(UUID socketId) {
        return socketUserMap.get(socketId);
    }

    public void unmapSocket(UUID socketId) {
        socketUserMap.remove(socketId);
    }

    // ─── userRooms ────────────────────────────────────────────────────────────

    public void setRoom(String userId, String roomId) {
        userRooms.put(userId, roomId);
    }

    public String getRoom(String userId) {
        return userRooms.get(userId);
    }

    public void removeRoom(String userId) {
        userRooms.remove(userId);
    }

    public boolean isInRoom(String userId) {
        return userRooms.containsKey(userId);
    }

    /** Returns total number of users currently in a room. */
    public int busyUserCount() {
        return userRooms.size();
    }

    // ─── reactionState ────────────────────────────────────────────────────────

    public void setReactionState(String roomId, ReactionState state) {
        reactionStates.put(roomId, state);
    }

    public ReactionState getReactionState(String roomId) {
        return reactionStates.get(roomId);
    }

    public void removeReactionState(String roomId) {
        if (roomId == null) return;
        ReactionState rs = reactionStates.remove(roomId);
        if (rs != null && rs.getGreenLightTask() != null) {
            rs.getGreenLightTask().cancel(false);
        }
        guessSecrets.remove(roomId);
        typingStates.remove(roomId);
        twoTruthsStates.remove(roomId);
        revealCards.remove(roomId);
    }

    public void setTwoTruthsState(String roomId, TwoTruthsState tts) {
        twoTruthsStates.put(roomId, tts);
    }

    public TwoTruthsState getTwoTruthsState(String roomId) {
        return twoTruthsStates.get(roomId);
    }

    public void removeTwoTruthsState(String roomId) {
        twoTruthsStates.remove(roomId);
    }

    public void setRevealCard(String roomId, RevealCard card) {
        revealCards.put(roomId, card);
    }

    public RevealCard getRevealCard(String roomId) {
        return revealCards.get(roomId);
    }

    public void removeRevealCard(String roomId) {
        revealCards.remove(roomId);
    }

    public void setGuessSecret(String roomId, int secret) {
        guessSecrets.put(roomId, secret);
    }

    public Integer getGuessSecret(String roomId) {
        return guessSecrets.get(roomId);
    }

    public void removeGuessSecret(String roomId) {
        guessSecrets.remove(roomId);
    }

    public void setTypingState(String roomId, TypingState ts) {
        typingStates.put(roomId, ts);
    }

    public TypingState getTypingState(String roomId) {
        return typingStates.get(roomId);
    }

    public void removeTypingState(String roomId) {
        typingStates.remove(roomId);
    }

    // ─── Utility ──────────────────────────────────────────────────────────────

    /**
     * Given a roomId of format "uidA-uidB", returns the partner of the given userId.
     * Returns null if the partner cannot be determined.
     */
    public String getPartnerUserId(String roomId, String myUserId) {
        if (roomId == null) return null;
        String[] parts = roomId.split("-", 2);
        for (String part : parts) {
            if (!part.equals(myUserId)) return part;
        }
        return null;
    }
}
