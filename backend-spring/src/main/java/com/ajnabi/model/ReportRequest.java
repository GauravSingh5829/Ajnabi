package com.ajnabi.model;

import lombok.Data;

/**
 * Request body for POST /api/report
 */
@Data
public class ReportRequest {
    private String title;
    private String description;
    private String type;
    private String roomId;
    private String partnerId;
}
