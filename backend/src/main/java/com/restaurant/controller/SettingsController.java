package com.restaurant.controller;

import com.restaurant.dto.Requests;
import com.restaurant.dto.Responses;
import com.restaurant.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private final SettingsService svc;
    public SettingsController(SettingsService svc) { this.svc = svc; }

    @GetMapping public Responses.SettingsRes get() { return svc.get(); }

    /** ADMIN only (enforced in SecurityConfig). */
    @PutMapping public Responses.SettingsRes update(@Valid @RequestBody Requests.SettingsReq r) { return svc.update(r); }
}
