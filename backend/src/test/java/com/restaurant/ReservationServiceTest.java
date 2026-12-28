package com.restaurant;

import com.restaurant.dto.Requests;
import com.restaurant.entity.*;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.*;
import com.restaurant.service.MasterDataService;
import com.restaurant.service.ReservationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class ReservationServiceTest {
    @Autowired MasterDataService master;
    @Autowired ReservationService reservations;
    @Autowired CustomerRepository customers;
    @Autowired DiningTableRepository tables;
    @Autowired com.restaurant.service.WaitlistService waitlist;
    @Autowired com.restaurant.service.SettingsService settings;
    @Autowired com.restaurant.repository.NotificationRepository notifications;

    private Customer customer;
    private DiningTable table2Seat;
    private DiningTable table6Seat;

    @BeforeEach
    void setup() {
        // Seeder already added demo data; create fresh fixtures with unique numbers
        String suffix = String.valueOf(System.nanoTime() % 1000000);
        customer = master.createCustomer(new Requests.CustomerReq("Test Guest", "9000000001", "test@example.com", null));
        table2Seat = master.createTable(new Requests.DiningTableReq("TX2-" + suffix, 2, "Test", "ACTIVE"));
        table6Seat = master.createTable(new Requests.DiningTableReq("TX6-" + suffix, 6, "Test", "ACTIVE"));
    }

    private Requests.ReservationReq req(Long tableId, LocalDate date, String start, String end, int guests) {
        return new Requests.ReservationReq(customer.getCustomerId(), tableId, date,
                LocalTime.parse(start), LocalTime.parse(end), guests, "BOOKED", null);
    }

    @Test
    void overlappingBookingIsRejected() {
        LocalDate d = LocalDate.now().plusDays(7);
        reservations.create(req(table2Seat.getTableId(), d, "19:00", "21:00", 2));
        ApiException ex = assertThrows(ApiException.class,
                () -> reservations.create(req(table2Seat.getTableId(), d, "20:00", "22:00", 2)));
        assertEquals(409, ex.getStatus().value());
    }

    @Test
    void backToBackBookingIsAllowed() {
        LocalDate d = LocalDate.now().plusDays(8);
        reservations.create(req(table2Seat.getTableId(), d, "19:00", "21:00", 2));
        assertDoesNotThrow(() -> reservations.create(req(table2Seat.getTableId(), d, "21:00", "22:00", 2)));
    }

    @Test
    void guestCountAboveCapacityIsRejected() {
        LocalDate d = LocalDate.now().plusDays(9);
        ApiException ex = assertThrows(ApiException.class,
                () -> reservations.create(req(table2Seat.getTableId(), d, "19:00", "20:00", 5)));
        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void outsideOpeningHoursIsRejected() {
        LocalDate d = LocalDate.now().plusDays(11);
        ApiException ex = assertThrows(ApiException.class,
                () -> reservations.create(req(table2Seat.getTableId(), d, "09:00", "10:00", 2)));
        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void overMaxDurationIsRejected() {
        LocalDate d = LocalDate.now().plusDays(12);
        ApiException ex = assertThrows(ApiException.class,
                () -> reservations.create(req(table2Seat.getTableId(), d, "12:00", "18:00", 2)));
        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void availabilityIsBestFitFirst() {
        LocalDate d = LocalDate.now().plusDays(13);
        var free = reservations.availableTables(d, LocalTime.of(19, 0), LocalTime.of(20, 0), 2);
        var capacities = free.stream().map(t -> t.getSeatingCapacity()).toList();
        var sorted = capacities.stream().sorted().toList();
        assertEquals(sorted, capacities);
    }

    @Test
    void bookingCreatesNotificationAndWaitlistWorks() {
        LocalDate d = LocalDate.now().plusDays(14);
        Reservation r = reservations.create(req(table2Seat.getTableId(), d, "19:00", "20:30", 2));
        assertTrue(notifications.findTop30ByOrderByCreatedAtDesc().stream()
                .anyMatch(n -> r.getReservationCode().equals(n.getReservationCode())), "notification for booking");

        var w = waitlist.create(new Requests.WaitlistReq("Wait Guest", "9000000002", d, LocalTime.of(19, 0), 3, "Window"));
        assertEquals("WAITING", w.getStatus());
        var seated = waitlist.setStatus(w.getWaitlistId(), "SEATED");
        assertEquals("SEATED", seated.getStatus());
    }

    @Test
    void themeSettingsPersist() {
        var saved = settings.update(new Requests.SettingsReq("La Table", "11:00", "23:00", 240, "dark", "olive"));
        assertEquals("dark", saved.themeMode());
        assertEquals("olive", saved.themeAccent());
        assertEquals("dark", settings.get().themeMode());
        // restore defaults for other tests
        settings.update(new Requests.SettingsReq("La Table", "11:00", "23:00", 240, "light", "terracotta"));
    }

    @Test
    void settingsDefaultsAndTrend() {
        assertEquals(LocalTime.of(11, 0), settings.getOpenTime());
        assertEquals(LocalTime.of(23, 0), settings.getCloseTime());
        assertEquals(7, reservations.dashboardTrend(7).size());
        assertEquals(1, reservations.dashboardTrend(1).size());
    }

    @Test
    void cancelledSlotBecomesAvailableAgain() {
        LocalDate d = LocalDate.now().plusDays(10);
        Reservation r = reservations.create(req(table6Seat.getTableId(), d, "19:00", "21:00", 4));
        reservations.changeStatus(r.getReservationId(), "CANCELLED");
        assertDoesNotThrow(() -> reservations.create(req(table6Seat.getTableId(), d, "19:30", "20:30", 4)));
        assertTrue(reservations.availableTables(d, LocalTime.of(19, 30), LocalTime.of(20, 30), 2)
                .stream().noneMatch(t -> t.getTableId().equals(table6Seat.getTableId())));
    }
}
