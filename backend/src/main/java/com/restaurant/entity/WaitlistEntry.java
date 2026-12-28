package com.restaurant.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Guest waiting for a table when the requested slot is full. Staff-managed. */
@Entity
@Table(name = "waitlist")
public class WaitlistEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long waitlistId;
    @Column(nullable = false, length = 120)
    private String customerName;
    @Column(nullable = false, length = 20)
    private String phone;
    @Column(nullable = false)
    private LocalDate reservationDate;
    @Column(nullable = false)
    private LocalTime startTime;
    @Column(nullable = false)
    private int guestCount;
    @Column(length = 500)
    private String notes;
    @Column(nullable = false, length = 20)
    private String status = "WAITING"; // WAITING | SEATED | CANCELLED
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getWaitlistId() { return waitlistId; }
    public void setWaitlistId(Long v) { this.waitlistId = v; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String v) { this.customerName = v; }
    public String getPhone() { return phone; }
    public void setPhone(String v) { this.phone = v; }
    public LocalDate getReservationDate() { return reservationDate; }
    public void setReservationDate(LocalDate v) { this.reservationDate = v; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime v) { this.startTime = v; }
    public int getGuestCount() { return guestCount; }
    public void setGuestCount(int v) { this.guestCount = v; }
    public String getNotes() { return notes; }
    public void setNotes(String v) { this.notes = v; }
    public String getStatus() { return status; }
    public void setStatus(String v) { this.status = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime v) { this.createdAt = v; }
}
