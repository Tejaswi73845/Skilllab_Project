-- Sample data for restaurant_db (ids may auto-increment differently if the
-- app already seeded rows; run this only on an empty schema).
-- The Spring Boot DataInitializer inserts equivalent demo data on first run.
USE restaurant_db;

INSERT INTO menu_categories (category_name, description, active) VALUES
 ('Starters', 'Small plates and soups', 1),
 ('Main Course', 'Grills, curries and signature mains', 1),
 ('Desserts & Beverages', 'Sweet endings and drinks', 1);

INSERT INTO menu_items (item_code, item_name, category_id, price, dietary_label, availability_status) VALUES
 ('STA-01', 'Tomato Basil Soup', 1, 249.00, 'Vegan', 'AVAILABLE'),
 ('MAIN-01', 'Butter Chicken', 2, 449.00, 'Non-Veg', 'AVAILABLE'),
 ('DES-01', 'Gulab Jamun Cheesecake', 3, 299.00, 'Vegetarian', 'AVAILABLE');

INSERT INTO dining_tables (table_number, seating_capacity, section_name, table_status) VALUES
 ('T1', 2, 'Window', 'ACTIVE'),
 ('T2', 4, 'Main Hall', 'ACTIVE'),
 ('T4', 6, 'Family Section', 'ACTIVE');

INSERT INTO customers (customer_name, phone, email, notes) VALUES
 ('Aarav Sharma', '9876543210', 'aarav@example.com', 'Prefers window seat'),
 ('Meera Nair', '9988776655', 'meera@example.com', 'Anniversary dinner');
