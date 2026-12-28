-- =====================================================================
-- Restaurant Table Reservation and Menu Management System — MySQL schema
-- Run:  mysql -u root -p < schema.sql
-- The Spring Boot app also creates/updates these tables via JPA
-- (spring.jpa.hibernate.ddl-auto=update); this script is the explicit,
-- examinable schema with FKs, unique and NOT NULL constraints.
-- =====================================================================
CREATE DATABASE IF NOT EXISTS restaurant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

-- One category groups many menu items (1-to-many)
CREATE TABLE IF NOT EXISTS menu_categories (
    category_id   BIGINT       NOT NULL AUTO_INCREMENT,
    category_name VARCHAR(80)  NOT NULL,
    description   VARCHAR(255) NULL,
    active        BIT(1)       NOT NULL DEFAULT 1,
    PRIMARY KEY (category_id),
    UNIQUE KEY uq_category_name (category_name)
) ENGINE=InnoDB;

-- Each menu item belongs to one category (many-to-one, mandatory)
CREATE TABLE IF NOT EXISTS menu_items (
    menu_item_id       BIGINT        NOT NULL AUTO_INCREMENT,
    item_code          VARCHAR(30)   NOT NULL,
    item_name          VARCHAR(120)  NOT NULL,
    category_id        BIGINT        NOT NULL,
    price              DECIMAL(10,2) NOT NULL,
    dietary_label      VARCHAR(40)   NULL,
    availability_status VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE',
    image_url          VARCHAR(500)  NULL,
    PRIMARY KEY (menu_item_id),
    UNIQUE KEY uq_item_code (item_code),
    CONSTRAINT fk_menu_item_category FOREIGN KEY (category_id)
        REFERENCES menu_categories (category_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_price_positive CHECK (price > 0)
) ENGINE=InnoDB;

-- A dining table can host many reservations at different times (1-to-many)
CREATE TABLE IF NOT EXISTS dining_tables (
    table_id        BIGINT      NOT NULL AUTO_INCREMENT,
    table_number    VARCHAR(20) NOT NULL,
    seating_capacity INT        NOT NULL,
    section_name    VARCHAR(60) NULL,
    table_status    VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    PRIMARY KEY (table_id),
    UNIQUE KEY uq_table_number (table_number),
    CONSTRAINT chk_capacity_positive CHECK (seating_capacity > 0)
) ENGINE=InnoDB;

-- A customer can make many reservations (1-to-many); email/phone not unique by design
CREATE TABLE IF NOT EXISTS customers (
    customer_id   BIGINT       NOT NULL AUTO_INCREMENT,
    customer_name VARCHAR(120) NOT NULL,
    phone         VARCHAR(20)  NOT NULL,
    email         VARCHAR(120) NULL,
    notes         VARCHAR(500) NULL,
    PRIMARY KEY (customer_id)
) ENGINE=InnoDB;

-- Staff accounts for the internal app only (customers never log in).
-- Passwords are BCrypt hashes; demo users admin/admin123 and staff/staff123
-- are seeded by the app's DataInitializer when this table is empty.
CREATE TABLE IF NOT EXISTS users (
    user_id       BIGINT       NOT NULL AUTO_INCREMENT,
    username      VARCHAR(60)  NOT NULL,
    display_name  VARCHAR(120) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'STAFF',
    enabled       BIT(1)       NOT NULL DEFAULT 1,
    created_at    DATETIME     NOT NULL,
    PRIMARY KEY (user_id),
    UNIQUE KEY uq_username (username)
) ENGINE=InnoDB;

-- Staff-editable settings (opening hours etc.); seeded with defaults by the app.
CREATE TABLE IF NOT EXISTS settings (
    setting_id    BIGINT       NOT NULL AUTO_INCREMENT,
    setting_key   VARCHAR(60)  NOT NULL,
    setting_value VARCHAR(255) NOT NULL,
    PRIMARY KEY (setting_id),
    UNIQUE KEY uq_setting_key (setting_key)
) ENGINE=InnoDB;

-- In-app staff notifications for booking events.
CREATE TABLE IF NOT EXISTS notifications (
    notification_id BIGINT       NOT NULL AUTO_INCREMENT,
    type            VARCHAR(30)  NOT NULL,
    title           VARCHAR(160) NOT NULL,
    message         VARCHAR(500) NOT NULL,
    reservation_code VARCHAR(30) NULL,
    is_read         BIT(1)       NOT NULL DEFAULT 0,
    created_at      DATETIME     NOT NULL,
    PRIMARY KEY (notification_id)
) ENGINE=InnoDB;

-- Guests waiting for a table when a slot is full (staff-managed).
CREATE TABLE IF NOT EXISTS waitlist (
    waitlist_id      BIGINT       NOT NULL AUTO_INCREMENT,
    customer_name    VARCHAR(120) NOT NULL,
    phone            VARCHAR(20)  NOT NULL,
    reservation_date DATE         NOT NULL,
    start_time       TIME         NOT NULL,
    guest_count      INT          NOT NULL,
    notes            VARCHAR(500) NULL,
    status           VARCHAR(20)  NOT NULL DEFAULT 'WAITING',
    created_at       DATETIME     NOT NULL,
    PRIMARY KEY (waitlist_id)
) ENGINE=InnoDB;

-- Each reservation is for exactly one customer and one table (mandatory FKs)
CREATE TABLE IF NOT EXISTS reservations (
    reservation_id   BIGINT      NOT NULL AUTO_INCREMENT,
    reservation_code VARCHAR(30) NOT NULL,
    customer_id      BIGINT      NOT NULL,
    table_id         BIGINT      NOT NULL,
    reservation_date DATE        NOT NULL,
    start_time       TIME        NOT NULL,
    end_time         TIME        NOT NULL,
    guest_count      INT         NOT NULL,
    status           VARCHAR(20) NOT NULL DEFAULT 'BOOKED',
    special_request  VARCHAR(500) NULL,
    created_at       DATETIME    NULL,
    updated_at       DATETIME    NULL,
    PRIMARY KEY (reservation_id),
    UNIQUE KEY uq_reservation_code (reservation_code),
    KEY idx_res_table_date (table_id, reservation_date),
    KEY idx_res_customer (customer_id),
    KEY idx_res_date (reservation_date),
    CONSTRAINT fk_res_customer FOREIGN KEY (customer_id)
        REFERENCES customers (customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_res_table FOREIGN KEY (table_id)
        REFERENCES dining_tables (table_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_guest_count_positive CHECK (guest_count > 0),
    CONSTRAINT chk_end_after_start CHECK (end_time > start_time)
) ENGINE=InnoDB;
