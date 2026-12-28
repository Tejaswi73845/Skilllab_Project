package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.entity.*;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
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
    private final SettingsService settings;
    private final NotificationService notifications;

    @Autowired
    public ReservationService(ReservationRepository reservations, CustomerRepository customers, DiningTableRepository tables,
                              SettingsService settings, NotificationService notifications) {
        this.reservations = reservations; this.customers = customers; this.tables = tables;
        this.settings = settings; this.notifications = notifications;
    }

    private LocalTime openTime() { return settings.getOpenTime(); }
    private LocalTime closeTime() { return settings.getCloseTime(); }
    private long maxDurationMinutes() { return settings.getMaxDurationMinutes(); }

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
        Reservation saved = reservations.save(res);
        notifications.notify("CREATED", "New reservation " + saved.getReservationCode(),
                describe(saved) + " · " + saved.getReservationDate() + " " + saved.getStartTime(), saved.getReservationCode());
        return saved;
    }

    private String describe(Reservation r) {
        return r.getCustomer().getCustomerName() + " · Table " + r.getDiningTable().getTableNumber()
                + " · " + r.getGuestCount() + " guest(s)";
    }

    public Reservation update(Long id, Requests.ReservationReq r) {
        Reservation res = get(id);
        apply(res, r, id);
        if (r.status() != null && !r.status().isBlank()) res.setStatus(normalizeStatus(r.status(), res.getStatus()));
        Reservation saved = reservations.save(res);
        notifications.notify("UPDATED", "Reservation updated " + saved.getReservationCode(),
                describe(saved) + " · " + saved.getReservationDate() + " " + saved.getStartTime(), saved.getReservationCode());
        return saved;
    }

    /** Hard delete — intended for mistaken/duplicated bookings. Normal flow is Cancel. */
    public void delete(Long id) {
        Reservation res = get(id);
        String code = res.getReservationCode();
        notifications.notify("DELETED", "Reservation deleted " + code, describe(res), code);
        reservations.deleteById(id);
    }

    public Reservation changeStatus(Long id, String status) {
        Reservation res = get(id);
        String s = normalizeStatus(status, null);
        // Re-check overlap when reactivating a booking
        if (BLOCKING.contains(s) && !res.getStatus().equals(s)) {
            checkOverlap(res.getDiningTable().getTableId(), res.getReservationDate(),
                    res.getStartTime(), res.getEndTime(), id);
        }
        res.setStatus(s);
        Reservation saved = reservations.save(res);
        String title = switch (s) {
            case "SEATED" -> "Guest checked in";
            case "COMPLETED" -> "Reservation completed";
            case "CANCELLED" -> "Reservation cancelled";
            case "NO_SHOW" -> "Reservation marked no-show";
            default -> "Reservation " + s.toLowerCase();
        };
        notifications.notify(s, title + " " + saved.getReservationCode(), describe(saved), saved.getReservationCode());
        return saved;
    }

    /** Per-day counts for the last N days ending today (reports chart). */
    public List<Map<String, Object>> dashboardTrend(int days) {
        int n = Math.max(1, Math.min(30, days));
        List<Map<String, Object>> rows = new ArrayList<>();
        LocalDate today = LocalDate.now();
        for (int i = n - 1; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            List<Reservation> day = reservations.findByReservationDateOrderByStartTimeAsc(d);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("date", d.toString());
            row.put("total", day.stream().filter(r -> !"CANCELLED".equals(r.getStatus())).count());
            row.put("booked", day.stream().filter(r -> "BOOKED".equals(r.getStatus())).count());
            row.put("seated", day.stream().filter(r -> "SEATED".equals(r.getStatus())).count());
            row.put("completed", day.stream().filter(r -> "COMPLETED".equals(r.getStatus())).count());
            row.put("cancelled", day.stream().filter(r -> "CANCELLED".equals(r.getStatus())).count());
            row.put("noShow", day.stream().filter(r -> "NO_SHOW".equals(r.getStatus())).count());
            rows.add(row);
        }
        return rows;
    }

    /** Tables free for the given slot (ACTIVE, capacity fits, no overlapping blocking booking). */
    public List<DiningTable> availableTables(LocalDate date, LocalTime start, LocalTime end, Integer guestCount) {
        if (date == null || start == null || end == null)
            throw ApiException.badRequest("date, startTime and endTime are required");
        if (!end.isAfter(start)) throw ApiException.badRequest("End time must be after start time");
        checkSlot(start, end);
        return tables.findByTableStatus("ACTIVE").stream()
                .filter(t -> guestCount == null || t.getSeatingCapacity() >= guestCount)
                .filter(t -> !hasOverlap(t.getTableId(), date, start, end, null))
                .sorted(Comparator.comparingInt(DiningTable::getSeatingCapacity).thenComparing(DiningTable::getTableNumber))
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
        // Hourly BOOKED/SEATED load across opening hours (for the dashboard bar chart)
        List<Map<String, Object>> hourly = new ArrayList<>();
        for (LocalTime h = openTime(); h.isBefore(closeTime()); h = h.plusHours(1)) {
            LocalTime hourStart = h, hourEnd = h.plusHours(1);
            long n = today.stream().filter(r -> BLOCKING.contains(r.getStatus()))
                    .filter(r -> hourStart.isBefore(r.getEndTime()) && hourEnd.isAfter(r.getStartTime())).count();
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("hour", hourStart.toString());
            row.put("count", n);
            hourly.add(row);
        }
        m.put("hourly", hourly);
        m.put("openTime", openTime().toString());
        m.put("closeTime", closeTime().toString());
        m.put("restaurantName", settings.getRestaurantName());
        return m;
    }

    /** CSV of reservations (optional date filter) for the staff export button. */
    public String exportCsv(LocalDate date) {
        StringBuilder sb = new StringBuilder("reservation_code,date,start_time,end_time,guests,customer,phone,table,status,special_request\n");
        for (Reservation r : all(date, null)) {
            sb.append(csv(r.getReservationCode())).append(',')
              .append(r.getReservationDate()).append(',')
              .append(r.getStartTime()).append(',')
              .append(r.getEndTime()).append(',')
              .append(r.getGuestCount()).append(',')
              .append(csv(r.getCustomer().getCustomerName())).append(',')
              .append(csv(r.getCustomer().getPhone())).append(',')
              .append(csv(r.getDiningTable().getTableNumber())).append(',')
              .append(r.getStatus()).append(',')
              .append(csv(r.getSpecialRequest() == null ? "" : r.getSpecialRequest()))
              .append('\n');
        }
        return sb.toString();
    }

    private static String csv(String v) {
        return '"' + v.replace("\"", "\"\"") + '"';
    }

    /** Opening-hours and duration rules shared by booking and the availability checker. */
    private void checkSlot(LocalTime start, LocalTime end) {
        if (start.isBefore(openTime()) || end.isAfter(closeTime()))
            throw ApiException.badRequest("Reservations must run within opening hours " + openTime() + "–" + closeTime() + ". Pick a slot inside those hours.");
        long mins = java.time.temporal.ChronoUnit.MINUTES.between(start, end);
        if (mins < 30) throw ApiException.badRequest("A reservation must be at least 30 minutes. Extend the end time.");
        if (mins > maxDurationMinutes()) throw ApiException.badRequest("A reservation can be at most " + maxDurationMinutes() + " minutes (" + (maxDurationMinutes() / 60) + " hours). Split it or shorten the end time.");
    }

    public LocalTime getOpenTime() { return openTime(); }
    public LocalTime getCloseTime() { return closeTime(); }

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
        checkSlot(r.startTime(), r.endTime());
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
