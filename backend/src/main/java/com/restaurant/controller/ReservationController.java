package com.restaurant.controller;
import com.restaurant.dto.*;
import com.restaurant.service.ReservationService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
@RestController
@RequestMapping("/api/reservations")
public class ReservationController {
    private final ReservationService svc;
    public ReservationController(ReservationService svc) { this.svc = svc; }

    @GetMapping public List<Responses.ReservationRes> all(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String status) {
        return svc.all(date, status).stream().map(Responses.ReservationRes::of).toList();
    }

    @GetMapping("/availability")
    public List<Responses.DiningTableRes> availability(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime,
            @RequestParam(required = false) Integer guestCount) {
        return svc.availableTables(date, startTime, endTime, guestCount).stream().map(Responses.DiningTableRes::of).toList();
    }

    @GetMapping("/export")
    public ResponseEntity<String> exportCsv(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"reservations" + (date == null ? "" : "-" + date) + ".csv\"")
                .contentType(new MediaType("text", "csv", java.nio.charset.StandardCharsets.UTF_8))
                .body(svc.exportCsv(date));
    }

    @GetMapping("/{id}") public Responses.ReservationRes one(@PathVariable Long id) { return Responses.ReservationRes.of(svc.get(id)); }

    @PostMapping public ResponseEntity<Responses.ReservationRes> create(@Valid @RequestBody Requests.ReservationReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.ReservationRes.of(svc.create(r))); }

    @PutMapping("/{id}") public Responses.ReservationRes update(@PathVariable Long id, @Valid @RequestBody Requests.ReservationReq r) {
        return Responses.ReservationRes.of(svc.update(id, r)); }

    @PutMapping("/{id}/status") public Responses.ReservationRes status(@PathVariable Long id, @Valid @RequestBody Requests.StatusReq r) {
        return Responses.ReservationRes.of(svc.changeStatus(id, r.status())); }

    @PutMapping("/{id}/check-in") public Responses.ReservationRes checkIn(@PathVariable Long id) {
        return Responses.ReservationRes.of(svc.changeStatus(id, "SEATED")); }

    @PutMapping("/{id}/cancel") public Responses.ReservationRes cancel(@PathVariable Long id) {
        return Responses.ReservationRes.of(svc.changeStatus(id, "CANCELLED")); }

    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { svc.delete(id); return ResponseEntity.noContent().build(); }
}
