package com.restaurant.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Forwards Angular client-side routes to the SPA entry point when the
 * built frontend is served by Spring Boot (production / PaaS hosting).
 * Paths under /api are handled by the REST controllers and never reach here.
 */
@Controller
public class SpaFallbackController {

    @GetMapping({"/login", "/dashboard", "/reservations", "/menu-items",
            "/menu-categories", "/dining-tables", "/customers", "/settings"})
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
