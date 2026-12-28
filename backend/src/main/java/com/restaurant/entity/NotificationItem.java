package com.restaurant.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** In-app staff notification (created/cancelled/checked-in events). */
@Entity
@Table(name = "notifications")
public class NotificationItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long notificationId;
    @Column(nullable = false, length = 30)
    private String type; // CREATED | UPDATED | CANCELLED | SEATED | COMPLETED | NO_SHOW | DELETED
    @Column(nullable = false, length = 160)
    private String title;
    @Column(nullable = false, length = 500)
    private String message;
    @Column(length = 30)
    private String reservationCode;
    @Column(nullable = false)
    private boolean isRead = false;
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getNotificationId() { return notificationId; }
    public void setNotificationId(Long v) { this.notificationId = v; }
    public String getType() { return type; }
    public void setType(String v) { this.type = v; }
    public String getTitle() { return title; }
    public void setTitle(String v) { this.title = v; }
    public String getMessage() { return message; }
    public void setMessage(String v) { this.message = v; }
    public String getReservationCode() { return reservationCode; }
    public void setReservationCode(String v) { this.reservationCode = v; }
    public boolean isRead() { return isRead; }
    public void setRead(boolean v) { this.isRead = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime v) { this.createdAt = v; }
}
