package com.restaurant.config;

import com.restaurant.dto.Requests;
import com.restaurant.entity.*;
import com.restaurant.repository.*;
import com.restaurant.service.MasterDataService;
import com.restaurant.service.ReservationService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Seeds demo data on first run (empty DB) so the app is demonstrable immediately. */
@Component
public class DataInitializer implements CommandLineRunner {
    private final MasterDataService master;
    private final ReservationService reservations;
    private final MenuCategoryRepository categories;
    private final AppUserRepository users;
    private final PasswordEncoder encoder;
    private final com.restaurant.service.SettingsService settings;

    public DataInitializer(MasterDataService master, ReservationService reservations, MenuCategoryRepository categories,
                           AppUserRepository users, PasswordEncoder encoder, com.restaurant.service.SettingsService settings) {
        this.master = master; this.reservations = reservations; this.categories = categories;
        this.users = users; this.encoder = encoder; this.settings = settings;
    }

    @Override
    public void run(String... args) {
        settings.ensureDefaults();
        if (users.count() == 0) {
            seedUser("admin", "Restaurant Manager", "admin123", "ADMIN");
            seedUser("staff", "Front Desk", "staff123", "STAFF");
            System.out.println("Staff logins seeded: admin/admin123 (ADMIN), staff/staff123 (STAFF) — change in production.");
        }
        if (categories.count() > 0) return;
        MenuCategory starters = master.createCategory(new Requests.CategoryReq("Starters", "Small plates and soups", true));
        MenuCategory mains = master.createCategory(new Requests.CategoryReq("Main Course", "Grills, curries and signature mains", true));
        MenuCategory desserts = master.createCategory(new Requests.CategoryReq("Desserts & Beverages", "Sweet endings and drinks", true));

        master.createItem(new Requests.MenuItemReq("STA-01", "Tomato Basil Soup", starters.getCategoryId(), new BigDecimal("249.00"), "Vegan", "AVAILABLE", null));
        master.createItem(new Requests.MenuItemReq("STA-02", "Paneer Tikka Angara", starters.getCategoryId(), new BigDecimal("349.00"), "Vegetarian", "AVAILABLE", null));
        master.createItem(new Requests.MenuItemReq("MAIN-01", "Butter Chicken", mains.getCategoryId(), new BigDecimal("449.00"), "Non-Veg", "AVAILABLE", null));
        master.createItem(new Requests.MenuItemReq("MAIN-02", "Dal-e-Khas with Jeera Rice", mains.getCategoryId(), new BigDecimal("329.00"), "Vegetarian", "AVAILABLE", null));
        master.createItem(new Requests.MenuItemReq("MAIN-03", "Grilled Salmon", mains.getCategoryId(), new BigDecimal("699.00"), "Non-Veg", "SEASONAL", null));
        master.createItem(new Requests.MenuItemReq("DES-01", "Gulab Jamun Cheesecake", desserts.getCategoryId(), new BigDecimal("299.00"), "Vegetarian", "AVAILABLE", null));
        master.createItem(new Requests.MenuItemReq("BEV-01", "Virgin Mint Mojito", desserts.getCategoryId(), new BigDecimal("179.00"), "Vegan", "AVAILABLE", null));

        DiningTable t1 = master.createTable(new Requests.DiningTableReq("T1", 2, "Window", "ACTIVE"));
        DiningTable t2 = master.createTable(new Requests.DiningTableReq("T2", 4, "Main Hall", "ACTIVE"));
        DiningTable t3 = master.createTable(new Requests.DiningTableReq("T3", 4, "Main Hall", "ACTIVE"));
        DiningTable t4 = master.createTable(new Requests.DiningTableReq("T4", 6, "Family Section", "ACTIVE"));
        DiningTable t5 = master.createTable(new Requests.DiningTableReq("T5", 8, "Family Section", "ACTIVE"));
        master.createTable(new Requests.DiningTableReq("T6", 2, "Patio", "OUT_OF_SERVICE"));

        Customer c1 = master.createCustomer(new Requests.CustomerReq("Aarav Sharma", "9876543210", "aarav@example.com", "Prefers window seat"));
        Customer c2 = master.createCustomer(new Requests.CustomerReq("Meera Nair", "9988776655", "meera@example.com", "Anniversary dinner"));
        Customer c3 = master.createCustomer(new Requests.CustomerReq("Rohan Patel", "9812345670", "rohan@example.com", ""));
        master.createCustomer(new Requests.CustomerReq("Sara Thomas", "9000011112", "sara@example.com", "Vegetarian tasting menu interest"));

        LocalDate today = LocalDate.now();
        reservations.create(new Requests.ReservationReq(c1.getCustomerId(), t2.getTableId(), today,
                LocalTime.of(13, 0), LocalTime.of(14, 30), 2, "SEATED", "Window-side if possible"));
        reservations.create(new Requests.ReservationReq(c2.getCustomerId(), t4.getTableId(), today,
                LocalTime.of(19, 30), LocalTime.of(21, 30), 4, "BOOKED", "Anniversary — cake at dessert"));
        reservations.create(new Requests.ReservationReq(c3.getCustomerId(), t1.getTableId(), today.plusDays(1),
                LocalTime.of(12, 30), LocalTime.of(13, 30), 2, "BOOKED", null));
        reservations.create(new Requests.ReservationReq(c1.getCustomerId(), t5.getTableId(), today.plusDays(1),
                LocalTime.of(19, 0), LocalTime.of(21, 0), 6, "BOOKED", "Family dinner"));
        System.out.println("Seed data created: categories, menu items, tables, customers, sample reservations.");
    }

    private void seedUser(String username, String displayName, String rawPassword, String role) {
        AppUser u = new AppUser();
        u.setUsername(username);
        u.setDisplayName(displayName);
        u.setPasswordHash(encoder.encode(rawPassword));
        u.setRole(role);
        users.save(u);
    }
}
