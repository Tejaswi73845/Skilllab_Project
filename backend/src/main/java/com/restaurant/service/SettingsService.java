package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.dto.Responses;
import com.restaurant.entity.AppSetting;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.AppSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.util.Map;

@Service
@Transactional
public class SettingsService {
    public static final String K_NAME = "restaurant_name";
    public static final String K_OPEN = "open_time";
    public static final String K_CLOSE = "close_time";
    public static final String K_MAX = "max_duration_minutes";
    public static final String K_THEME_MODE = "theme_mode";
    public static final String K_THEME_ACCENT = "theme_accent";

    private final AppSettingRepository repo;

    public SettingsService(AppSettingRepository repo) { this.repo = repo; }

    @Transactional(readOnly = true)
    public Responses.SettingsRes get() {
        return new Responses.SettingsRes(getRestaurantName(), getOpenTime().toString(), getCloseTime().toString(), getMaxDurationMinutes(), getThemeMode(), getThemeAccent());
    }

    public Responses.SettingsRes update(Requests.SettingsReq r) {
        LocalTime open, close;
        try {
            open = LocalTime.parse(r.openTime().trim());
            close = LocalTime.parse(r.closeTime().trim());
        } catch (Exception e) {
            throw ApiException.badRequest("Opening/closing times must be HH:mm");
        }
        if (!close.isAfter(open)) throw ApiException.badRequest("Closing time must be after opening time");
        if (r.themeMode() != null && !r.themeMode().isBlank()) {
            String m = r.themeMode().trim().toLowerCase();
            if (!m.equals("light") && !m.equals("dark")) throw ApiException.badRequest("Theme mode must be light or dark");
            set(K_THEME_MODE, m);
        }
        if (r.themeAccent() != null && !r.themeAccent().isBlank()) {
            String a = r.themeAccent().trim().toLowerCase();
            if (!java.util.Set.of("terracotta", "olive", "teal", "navy").contains(a)) throw ApiException.badRequest("Unknown accent theme '" + a + "'");
            set(K_THEME_ACCENT, a);
        }
        if (r.restaurantName() != null && !r.restaurantName().isBlank()) set(K_NAME, r.restaurantName().trim());
        set(K_OPEN, open.toString());
        set(K_CLOSE, close.toString());
        set(K_MAX, String.valueOf(r.maxDurationMinutes()));
        return get();
    }

    @Transactional(readOnly = true)
    public String getRestaurantName() { return value(K_NAME, "La Table"); }

    @Transactional(readOnly = true)
    public LocalTime getOpenTime() { return parseTime(value(K_OPEN, "11:00"), LocalTime.of(11, 0)); }

    @Transactional(readOnly = true)
    public LocalTime getCloseTime() { return parseTime(value(K_CLOSE, "23:00"), LocalTime.of(23, 0)); }

    @Transactional(readOnly = true)
    public int getMaxDurationMinutes() {
        try { return Integer.parseInt(value(K_MAX, "240")); } catch (NumberFormatException e) { return 240; }
    }

    @Transactional(readOnly = true)
    public String getThemeMode() { return value(K_THEME_MODE, "light"); }

    @Transactional(readOnly = true)
    public String getThemeAccent() { return value(K_THEME_ACCENT, "terracotta"); }

    public void ensureDefaults() {
        setIfAbsent(K_NAME, "La Table");
        setIfAbsent(K_OPEN, "11:00");
        setIfAbsent(K_CLOSE, "23:00");
        setIfAbsent(K_MAX, "240");
        setIfAbsent(K_THEME_MODE, "light");
        setIfAbsent(K_THEME_ACCENT, "terracotta");
    }

    private void setIfAbsent(String k, String v) { if (repo.findBySettingKey(k).isEmpty()) set(k, v); }

    private void set(String k, String v) {
        AppSetting s = repo.findBySettingKey(k).orElseGet(AppSetting::new);
        s.setSettingKey(k); s.setSettingValue(v);
        repo.save(s);
    }

    private String value(String k, String fallback) {
        return repo.findBySettingKey(k).map(AppSetting::getSettingValue).orElse(fallback);
    }

    private LocalTime parseTime(String v, LocalTime fallback) {
        try { return LocalTime.parse(v); } catch (Exception e) { return fallback; }
    }
}
