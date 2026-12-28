package com.restaurant.dto;

import com.restaurant.entity.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class Responses {
    private Responses() {}

    public record CategoryRes(Long categoryId, String categoryName, String description, boolean active) {
        public static CategoryRes of(MenuCategory c) {
            return new CategoryRes(c.getCategoryId(), c.getCategoryName(), c.getDescription(), c.isActive());
        }
    }

    public record MenuItemRes(Long menuItemId, String itemCode, String itemName, Long categoryId,
                              String categoryName, BigDecimal price, String dietaryLabel, String availabilityStatus, String imageUrl) {
        public static MenuItemRes of(MenuItem i) {
            return new MenuItemRes(i.getMenuItemId(), i.getItemCode(), i.getItemName(),
                    i.getCategory().getCategoryId(), i.getCategory().getCategoryName(),
                    i.getPrice(), i.getDietaryLabel(), i.getAvailabilityStatus(), i.getImageUrl());
        }
    }

    public record DiningTableRes(Long tableId, String tableNumber, int seatingCapacity,
                                 String sectionName, String tableStatus) {
        public static DiningTableRes of(DiningTable t) {
            return new DiningTableRes(t.getTableId(), t.getTableNumber(), t.getSeatingCapacity(),
                    t.getSectionName(), t.getTableStatus());
        }
    }

    public record CustomerRes(Long customerId, String customerName, String phone, String email, String notes) {
        public static CustomerRes of(Customer c) {
            return new CustomerRes(c.getCustomerId(), c.getCustomerName(), c.getPhone(), c.getEmail(), c.getNotes());
        }
    }

    public record ReservationRes(Long reservationId, String reservationCode, Long customerId, String customerName,
                                 String customerPhone, Long tableId, String tableNumber, int tableCapacity,
                                 LocalDate reservationDate, LocalTime startTime, LocalTime endTime,
                                 int guestCount, String status, String specialRequest, LocalDateTime createdAt, LocalDateTime updatedAt) {
        public static ReservationRes of(Reservation r) {
            return new ReservationRes(r.getReservationId(), r.getReservationCode(),
                    r.getCustomer().getCustomerId(), r.getCustomer().getCustomerName(), r.getCustomer().getPhone(),
                    r.getDiningTable().getTableId(), r.getDiningTable().getTableNumber(),
                    r.getDiningTable().getSeatingCapacity(), r.getReservationDate(), r.getStartTime(),
                    r.getEndTime(), r.getGuestCount(), r.getStatus(), r.getSpecialRequest(),
                    r.getCreatedAt(), r.getUpdatedAt());
        }
    }

    public record AuthRes(String token, String username, String displayName, String role) {}

    public record SettingsRes(String restaurantName, String openTime, String closeTime, int maxDurationMinutes,
                              String themeMode, String themeAccent) {}

    public record NotificationRes(Long notificationId, String type, String title, String message,
                                  String reservationCode, boolean read, LocalDateTime createdAt) {
        public static NotificationRes of(NotificationItem n) {
            return new NotificationRes(n.getNotificationId(), n.getType(), n.getTitle(), n.getMessage(),
                    n.getReservationCode(), n.isRead(), n.getCreatedAt());
        }
    }

    public record WaitlistRes(Long waitlistId, String customerName, String phone, LocalDate reservationDate,
                              LocalTime startTime, int guestCount, String notes, String status, LocalDateTime createdAt) {
        public static WaitlistRes of(com.restaurant.entity.WaitlistEntry w) {
            return new WaitlistRes(w.getWaitlistId(), w.getCustomerName(), w.getPhone(), w.getReservationDate(),
                    w.getStartTime(), w.getGuestCount(), w.getNotes(), w.getStatus(), w.getCreatedAt());
        }
    }
}
