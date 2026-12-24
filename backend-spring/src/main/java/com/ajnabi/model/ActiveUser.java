package com.ajnabi.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.List;
import java.util.concurrent.ScheduledFuture;

/**
 * Represents an active user session in memory.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ActiveUser {

    /** The UUID of the current Socket.IO session (changes on reconnect). */
    private String socketId;

    /** The display name chosen by the user. */
    private String name;

    /**
     * Presence status.
     * Possible values: "active", "inactive", "disconnected"
     */
    private String status;

    /**
     * Handle to the 60-second reconnection timer.
     */
    private ScheduledFuture<?> disconnectTimer;

    /** Matchmaking preferences for 1:1 queue. */
    private String lang = "any";
    private String matchWith = "anywhere";
    private String country = "GLOBAL";
    private String gender = "any";
    private String targetGender = "any";
    private List<String> vibes = List.of();
    private long queueJoinedAt = 0L;

    public ActiveUser(String socketId, String name, String status, ScheduledFuture<?> disconnectTimer) {
        this.socketId = socketId;
        this.name = name;
        this.status = status;
        this.disconnectTimer = disconnectTimer;
    }
}
