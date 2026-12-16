package com.ajnabi.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.util.concurrent.ScheduledFuture;

/**
 * Holds the server-side state for an active Reaction Time game.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReactionState {

    /** Whether the green light has fired — clicks before this are invalid. */
    private boolean active;

    /** System.currentTimeMillis() when the green light fired. */
    private long startTime;

    /** Prevents double-winner on rapid simultaneous clicks. */
    private boolean winnerDeclared;

    /** Handle to cancel scheduled green-light task if room closes early. */
    private ScheduledFuture<?> greenLightTask;

    public ReactionState(boolean active, long startTime, boolean winnerDeclared) {
        this.active = active;
        this.startTime = startTime;
        this.winnerDeclared = winnerDeclared;
    }
}
