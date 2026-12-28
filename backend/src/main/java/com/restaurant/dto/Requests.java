package com.restaurant.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public final class Requests {
    private Requests() {}

    public record CategoryReq(
            @NotBlank(message = "Category name is required") @Size(max = 80) String categoryName,
            @Size(max = 255) String description,
            Boolean active) {}

    public record MenuItemReq(
            @NotBlank(message = "Item code is required") @Size(max = 30) String itemCode,
            @NotBlank(message = "Item name is required") @Size(max = 120) String itemName,
            @NotNull(message = "Category is required") Long categoryId,
            @NotNull(message = "Price is required") @DecimalMin(value = "0.01", message = "Price must be greater than 0") BigDecimal price,
            @Size(max = 40) String dietaryLabel,
            @Size(max = 20) String availabilityStatus,
            @Size(max = 500) String imageUrl) {}

    public record DiningTableReq(
            @NotBlank(message = "Table number is required") @Size(max = 20) String tableNumber,
            @NotNull(message = "Seating capacity is required") @Min(value = 1, message = "Capacity must be at least 1") @Max(value = 30, message = "Capacity cannot exceed 30") Integer seatingCapacity,
            @Size(max = 60) String sectionName,
            @Size(max = 20) String tableStatus) {}

    public record CustomerReq(
            @NotBlank(message = "Customer name is required") @Size(max = 120) String customerName,
            @NotBlank(message = "Phone is required") @Pattern(regexp = "^[+]?[0-9\\s\\-()]{7,20}$", message = "Enter a valid phone number") String phone,
            @Email(message = "Enter a valid email") @Size(max = 120) String email,
            @Size(max = 500) String notes) {}

    public record ReservationReq(
            @NotNull(message = "Customer is required") Long customerId,
            @NotNull(message = "Table is required") Long tableId,
            @NotNull(message = "Reservation date is required") LocalDate reservationDate,
            @NotNull(message = "Start time is required") LocalTime startTime,
            @NotNull(message = "End time is required") LocalTime endTime,
            @NotNull(message = "Guest count is required") @Min(value = 1, message = "At least 1 guest") Integer guestCount,
            @Size(max = 20) String status,
            @Size(max = 500) String specialRequest) {}

    public record StatusReq(@NotBlank(message = "Status is required") String status) {}

    public record SettingsReq(
            @Size(max = 120) String restaurantName,
            @NotBlank(message = "Opening time is required") String openTime,
            @NotBlank(message = "Closing time is required") String closeTime,
            @NotNull(message = "Max duration is required") @Min(value = 30, message = "Max duration must be at least 30 minutes") @Max(value = 480, message = "Max duration cannot exceed 480 minutes") Integer maxDurationMinutes,
            @Pattern(regexp = "light|dark", message = "Theme mode must be light or dark") String themeMode,
            @Pattern(regexp = "terracotta|olive|teal|navy", message = "Unknown accent theme") String themeAccent) {}

    public record WaitlistReq(
            @NotBlank(message = "Customer name is required") @Size(max = 120) String customerName,
            @NotBlank(message = "Phone is required") @Pattern(regexp = "^[+]?[0-9\\s\\-()]{7,20}$", message = "Enter a valid phone number") String phone,
            @NotNull(message = "Date is required") LocalDate reservationDate,
            @NotNull(message = "Start time is required") LocalTime startTime,
            @NotNull(message = "Guest count is required") @Min(value = 1, message = "At least 1 guest") Integer guestCount,
            @Size(max = 500) String notes) {}

    public record LoginReq(
            @NotBlank(message = "Username is required") String username,
            @NotBlank(message = "Password is required") String password) {}

    public record RegisterReq(
            @NotBlank(message = "Username is required") @Size(max = 60) String username,
            @NotBlank(message = "Display name is required") @Size(max = 120) String displayName,
            @NotBlank(message = "Password is required") @Size(min = 8, message = "Password must be at least 8 characters") String password,
            @Pattern(regexp = "ADMIN|STAFF", message = "Role must be ADMIN or STAFF") String role) {}
}
