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
    void cancelledSlotBecomesAvailableAgain() {
        LocalDate d = LocalDate.now().plusDays(10);
        Reservation r = reservations.create(req(table6Seat.getTableId(), d, "19:00", "21:00", 4));
        reservations.changeStatus(r.getReservationId(), "CANCELLED");
        assertDoesNotThrow(() -> reservations.create(req(table6Seat.getTableId(), d, "19:30", "20:30", 4)));
        assertTrue(reservations.availableTables(d, LocalTime.of(19, 30), LocalTime.of(20, 30), 2)
                .stream().noneMatch(t -> t.getTableId().equals(table6Seat.getTableId())));
    }
}
