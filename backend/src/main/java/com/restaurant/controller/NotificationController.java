package com.restaurant.controller;

import com.restaurant.dto.Responses;
import com.restaurant.service.NotificationService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService svc;
    public NotificationController(NotificationService svc) { this.svc = svc; }

    @GetMapping public Map<String, Object> summary() { return svc.summary(); }

    @GetMapping("/latest") public List<Responses.NotificationRes> latest() { return svc.latest(); }

    @PutMapping("/{id}/read") public void markRead(@PathVariable Long id) { svc.markRead(id); }

    @PostMapping("/read-all") public Map<String, Object> markAllRead() {
        return Map.of("updated", svc.markAllRead());
    }
}
