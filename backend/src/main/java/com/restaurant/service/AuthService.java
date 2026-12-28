package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.dto.Responses;
import com.restaurant.entity.AppUser;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.AppUserRepository;
import com.restaurant.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AuthService {
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(AppUserRepository users, PasswordEncoder encoder, JwtService jwt) {
        this.users = users; this.encoder = encoder; this.jwt = jwt;
    }

    public Responses.AuthRes login(Requests.LoginReq r) {
        AppUser u = users.findByUsernameIgnoreCase(r.username().trim())
                .orElseThrow(() -> ApiException.unauthorized("Invalid username or password"));
        if (!u.isEnabled() || !encoder.matches(r.password(), u.getPasswordHash()))
            throw ApiException.unauthorized("Invalid username or password");
        return new Responses.AuthRes(jwt.generate(u), u.getUsername(), u.getDisplayName(), u.getRole());
    }

    public Responses.AuthRes register(Requests.RegisterReq r) {
        if (users.existsByUsernameIgnoreCase(r.username().trim()))
            throw ApiException.conflict("Username '" + r.username().trim() + "' already exists");
        AppUser u = new AppUser();
        u.setUsername(r.username().trim());
        u.setDisplayName(r.displayName().trim());
        u.setPasswordHash(encoder.encode(r.password()));
        u.setRole(r.role() == null ? "STAFF" : r.role());
        users.save(u);
        return new Responses.AuthRes(jwt.generate(u), u.getUsername(), u.getDisplayName(), u.getRole());
    }

    public AppUser me(String username) {
        return users.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> ApiException.unauthorized("Account not found"));
    }
}
