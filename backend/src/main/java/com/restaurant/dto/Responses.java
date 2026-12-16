package com.restaurant.dto;

import com.restaurant.entity.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public final class Responses {
    private Responses() {}

    public record CategoryRes(Long categoryId, String categoryName, String description, boolean active) {
        public static CategoryRes of(MenuCategory c) {
            return new CategoryRes(c.getCategoryId(), c.getCategoryName(), c.getDescription(), c.isActive());
        }
    }

    public record MenuItemRes(Long menuItemId, String itemCode, String itemName, Long categoryId,
                              String categoryName, BigDecimal price, String dietaryLabel, String availabilityStatus) {
        public static MenuItemRes of(MenuItem i) {
            return new MenuItemRes(i.getMenuItemId(), i.getItemCode(), i.getItemName(),
                    i.getCategory().getCategoryId(), i.getCategory().getCategoryName(),
                    i.getPrice(), i.getDietaryLabel(), i.getAvailabilityStatus());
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
                                 int guestCount, String status, String specialRequest) {
        public static ReservationRes of(Reservation r) {
            return new ReservationRes(r.getReservationId(), r.getReservationCode(),
                    r.getCustomer().getCustomerId(), r.getCustomer().getCustomerName(), r.getCustomer().getPhone(),
                    r.getDiningTable().getTableId(), r.getDiningTable().getTableNumber(),
                    r.getDiningTable().getSeatingCapacity(), r.getReservationDate(), r.getStartTime(),
                    r.getEndTime(), r.getGuestCount(), r.getStatus(), r.getSpecialRequest());
        }
    }
}
