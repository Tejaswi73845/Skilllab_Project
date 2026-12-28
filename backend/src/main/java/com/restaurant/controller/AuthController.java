package com.restaurant.controller;

import com.restaurant.dto.Requests;
import com.restaurant.dto.Responses;
import com.restaurant.entity.AppUser;
import com.restaurant.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/login")
    public Responses.AuthRes login(@Valid @RequestBody Requests.LoginReq r) { return auth.login(r); }

    /** ADMIN only (enforced in SecurityConfig). */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Responses.AuthRes register(@Valid @RequestBody Requests.RegisterReq r) { return auth.register(r); }

    @GetMapping("/me")
    public Responses.AuthRes me(Authentication authentication) {
        if (authentication == null) throw com.restaurant.exception.ApiException.unauthorized("Login required");
        AppUser u = auth.me(authentication.getName());
        return new Responses.AuthRes(null, u.getUsername(), u.getDisplayName(), u.getRole());
    }
}
