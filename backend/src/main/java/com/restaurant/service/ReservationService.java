package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.entity.*;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class ReservationService {
    private static final Set<String> BLOCKING = Set.of("BOOKED", "SEATED");
    private static final Set<String> STATUSES = Set.of("BOOKED", "SEATED", "COMPLETED", "CANCELLED", "NO_SHOW");

    private final ReservationRepository reservations;
    private final CustomerRepository customers;
    private final DiningTableRepository tables;

    public ReservationService(ReservationRepository reservations, CustomerRepository customers, DiningTableRepository tables) {
        this.reservations = reservations; this.customers = customers; this.tables = tables;
    }

    public List<Reservation> all(LocalDate date, String status) {
        if (date != null) return reservations.findByReservationDateOrderByStartTimeAsc(date);
        if (status != null && !status.isBlank()) return reservations.findByStatus(status.toUpperCase());
        List<Reservation> all = reservations.findAll();
        all.sort(Comparator.comparing(Reservation::getReservationDate).thenComparing(Reservation::getStartTime));
        return all;
    }

    public Reservation get(Long id) {
        return reservations.findById(id).orElseThrow(() -> ApiException.notFound("Reservation"));
    }

    public Reservation create(Requests.ReservationReq r) {
        Reservation res = new Reservation();
        apply(res, r, null);
        res.setReservationCode(nextCode(r.reservationDate()));
        res.setStatus(normalizeStatus(r.status(), "BOOKED"));
        return reservations.save(res);
    }

    public Reservation update(Long id, Requests.ReservationReq r) {
        Reservation res = get(id);
        apply(res, r, id);
        if (r.status() != null && !r.status().isBlank()) res.setStatus(normalizeStatus(r.status(), res.getStatus()));
        return reservations.save(res);
    }

    /** Hard delete — intended for mistaken/duplicated bookings. Normal flow is Cancel. */
    public void delete(Long id) { get(id); reservations.deleteById(id); }

    public Reservation changeStatus(Long id, String status) {
        Reservation res = get(id);
        String s = normalizeStatus(status, null);
        // Re-check overlap when reactivating a booking
        if (BLOCKING.contains(s) && !res.getStatus().equals(s)) {
            checkOverlap(res.getDiningTable().getTableId(), res.getReservationDate(),
                    res.getStartTime(), res.getEndTime(), id);
        }
        res.setStatus(s);
        return reservations.save(res);
    }

    /** Tables free for the given slot (ACTIVE, capacity fits, no overlapping blocking booking). */
    public List<DiningTable> availableTables(LocalDate date, LocalTime start, LocalTime end, Integer guestCount) {
        if (date == null || start == null || end == null)
            throw ApiException.badRequest("date, startTime and endTime are required");
        if (!end.isAfter(start)) throw ApiException.badRequest("End time must be after start time");
        return tables.findByTableStatus("ACTIVE").stream()
                .filter(t -> guestCount == null || t.getSeatingCapacity() >= guestCount)
                .filter(t -> !hasOverlap(t.getTableId(), date, start, end, null))
                .collect(Collectors.toList());
    }

    public Map<String, Object> dashboardSummary(LocalDate date) {
        LocalDate d = date == null ? LocalDate.now() : date;
        long totalTables = tables.count();
        long activeTables = tables.findByTableStatus("ACTIVE").size();
        List<Reservation> today = reservations.findByReservationDateOrderByStartTimeAsc(d);
        long seatedTables = today.stream().filter(r -> "SEATED".equals(r.getStatus()))
                .map(r -> r.getDiningTable().getTableId()).distinct().count();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("date", d.toString());
        m.put("totalTables", totalTables);
        m.put("activeTables", activeTables);
        m.put("outOfServiceTables", totalTables - activeTables);
        m.put("totalReservationsToday", today.stream().filter(r -> !"CANCELLED".equals(r.getStatus())).count());
        m.put("bookedToday", reservations.countByReservationDateAndStatus(d, "BOOKED"));
        m.put("seatedToday", reservations.countByReservationDateAndStatus(d, "SEATED"));
        m.put("completedToday", reservations.countByReservationDateAndStatus(d, "COMPLETED"));
        m.put("cancelledToday", reservations.countByReservationDateAndStatus(d, "CANCELLED"));
        m.put("noShowToday", reservations.countByReservationDateAndStatus(d, "NO_SHOW"));
        m.put("occupiedTables", seatedTables);
        m.put("freeTablesApprox", Math.max(activeTables - seatedTables, 0));
        return m;
    }

    // ---------- business rules ----------
    private void apply(Reservation res, Requests.ReservationReq r, Long excludeId) {
        Customer customer = customers.findById(r.customerId())
                .orElseThrow(() -> ApiException.notFound("Customer"));
        DiningTable table = tables.findById(r.tableId())
                .orElseThrow(() -> ApiException.notFound("Dining table"));

        if (r.reservationDate() == null) throw ApiException.badRequest("Reservation date is required");
        if (r.reservationDate().isBefore(LocalDate.now()))
            throw ApiException.badRequest("Reservation date cannot be in the past");
        if (r.startTime() == null || r.endTime() == null || !r.endTime().isAfter(r.startTime()))
            throw ApiException.badRequest("End time must be after start time");
        if (!"ACTIVE".equals(table.getTableStatus()))
            throw ApiException.conflict("Table " + table.getTableNumber() + " is OUT_OF_SERVICE and cannot be booked");
        if (r.guestCount() > table.getSeatingCapacity())
            throw ApiException.badRequest("Guest count (" + r.guestCount() + ") exceeds seating capacity of table "
                    + table.getTableNumber() + " (" + table.getSeatingCapacity() + ")");

        String wanted = normalizeStatus(r.status(), res.getStatus() == null ? "BOOKED" : res.getStatus());
        if (BLOCKING.contains(wanted)) checkOverlap(table.getTableId(), r.reservationDate(), r.startTime(), r.endTime(), excludeId);

        res.setCustomer(customer);
        res.setDiningTable(table);
        res.setReservationDate(r.reservationDate());
        res.setStartTime(r.startTime());
        res.setEndTime(r.endTime());
        res.setGuestCount(r.guestCount());
        res.setSpecialRequest(r.specialRequest());
    }

    private void checkOverlap(Long tableId, LocalDate date, LocalTime start, LocalTime end, Long excludeId) {
        if (hasOverlap(tableId, date, start, end, excludeId)) {
            DiningTable t = tables.findById(tableId).orElseThrow();
            throw ApiException.conflict("Table " + t.getTableNumber() + " is already booked for part of "
                    + start + "–" + end + " on " + date + ". Choose another table or time.");
        }
    }

    private boolean hasOverlap(Long tableId, LocalDate date, LocalTime start, LocalTime end, Long excludeId) {
        return reservations.findByDiningTable_TableIdAndReservationDate(tableId, date).stream()
                .filter(r -> BLOCKING.contains(r.getStatus()))
                .filter(r -> excludeId == null || !r.getReservationId().equals(excludeId))
                .anyMatch(r -> start.isBefore(r.getEndTime()) && end.isAfter(r.getStartTime()));
    }

    private String normalizeStatus(String status, String fallback) {
        if (status == null || status.isBlank()) {
            if (fallback == null) throw ApiException.badRequest("Status is required");
            return fallback;
        }
        String s = status.trim().toUpperCase().replace(' ', '_');
        if (!STATUSES.contains(s)) throw ApiException.badRequest("Invalid status '" + status + "'. Use one of " + STATUSES);
        return s;
    }

    private String nextCode(LocalDate date) {
        String prefix = "RSV-" + date.toString().replace("-", "") + "-";
        long seq = reservations.findByReservationDateOrderByStartTimeAsc(date).size() + 1;
        Set<String> existing = reservations.findAll().stream()
                .map(Reservation::getReservationCode).collect(Collectors.toSet());
        String code;
        do {
            code = prefix + String.format("%03d", seq++);
        } while (existing.contains(code));
        return code;
    }
}
