package com.restaurant.controller;

import com.restaurant.dto.Requests;
import com.restaurant.dto.Responses;
import com.restaurant.service.WaitlistService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/waitlist")
public class WaitlistController {
    private final WaitlistService svc;
    public WaitlistController(WaitlistService svc) { this.svc = svc; }

    @GetMapping
    public List<Responses.WaitlistRes> all(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return svc.all(date).stream().map(Responses.WaitlistRes::of).toList();
    }

    @PostMapping
    public ResponseEntity<Responses.WaitlistRes> create(@Valid @RequestBody Requests.WaitlistReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.WaitlistRes.of(svc.create(r)));
    }

    @PutMapping("/{id}/status")
    public Responses.WaitlistRes status(@PathVariable Long id, @Valid @RequestBody Requests.StatusReq r) {
        return Responses.WaitlistRes.of(svc.setStatus(id, r.status()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) { svc.delete(id); return ResponseEntity.noContent().build(); }
}
