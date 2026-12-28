package com.restaurant.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

@Entity
@Table(name = "reservations")
public class Reservation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long reservationId;
    @Column(nullable = false, unique = true, length = 30)
    private String reservationCode;
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "table_id", nullable = false)
    private DiningTable diningTable;
    @Column(nullable = false)
    private LocalDate reservationDate;
    @Column(nullable = false)
    private LocalTime startTime;
    @Column(nullable = false)
    private LocalTime endTime;
    @Column(nullable = false)
    private int guestCount;
    @Column(nullable = false, length = 20)
    private String status = "BOOKED"; // BOOKED | SEATED | COMPLETED | CANCELLED | NO_SHOW
    @Column(length = 500)
    private String specialRequest;
    @Column(updatable = false)
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist void onCreate() { LocalDateTime n = LocalDateTime.now(); createdAt = n; updatedAt = n; }
    @PreUpdate void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getReservationId() { return reservationId; }
    public void setReservationId(Long v) { this.reservationId = v; }
    public String getReservationCode() { return reservationCode; }
    public void setReservationCode(String v) { this.reservationCode = v; }
    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer v) { this.customer = v; }
    public DiningTable getDiningTable() { return diningTable; }
    public void setDiningTable(DiningTable v) { this.diningTable = v; }
    public LocalDate getReservationDate() { return reservationDate; }
    public void setReservationDate(LocalDate v) { this.reservationDate = v; }
    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime v) { this.startTime = v; }
    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime v) { this.endTime = v; }
    public int getGuestCount() { return guestCount; }
    public void setGuestCount(int v) { this.guestCount = v; }
    public String getStatus() { return status; }
    public void setStatus(String v) { this.status = v; }
    public String getSpecialRequest() { return specialRequest; }
    public void setSpecialRequest(String v) { this.specialRequest = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime v) { this.createdAt = v; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime v) { this.updatedAt = v; }
}
