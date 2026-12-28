package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.entity.*;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.time.LocalDate;

@Service
@Transactional
public class MasterDataService {
    private final MenuCategoryRepository categories;
    private final MenuItemRepository items;
    private final DiningTableRepository tables;
    private final CustomerRepository customers;
    private final ReservationRepository reservations;

    public MasterDataService(MenuCategoryRepository categories, MenuItemRepository items,
                             DiningTableRepository tables, CustomerRepository customers,
                             ReservationRepository reservations) {
        this.categories = categories; this.items = items; this.tables = tables;
        this.customers = customers; this.reservations = reservations;
    }

    // ---------- Menu categories ----------
    public List<MenuCategory> allCategories() { return categories.findAll(); }
    public MenuCategory category(Long id) { return categories.findById(id).orElseThrow(() -> ApiException.notFound("Menu category")); }

    public MenuCategory createCategory(Requests.CategoryReq r) {
        if (categories.existsByCategoryNameIgnoreCase(r.categoryName().trim()))
            throw ApiException.conflict("A category named '" + r.categoryName().trim() + "' already exists");
        MenuCategory c = new MenuCategory();
        applyCategory(c, r);
        return categories.save(c);
    }

    public MenuCategory updateCategory(Long id, Requests.CategoryReq r) {
        MenuCategory c = category(id);
        if (categories.existsByCategoryNameIgnoreCase(r.categoryName().trim()) &&
                !c.getCategoryName().equalsIgnoreCase(r.categoryName().trim()))
            throw ApiException.conflict("A category named '" + r.categoryName().trim() + "' already exists");
        applyCategory(c, r);
        return categories.save(c);
    }

    public void deleteCategory(Long id) {
        category(id);
        long n = items.countByCategory_CategoryId(id);
        if (n > 0) throw ApiException.conflict("Cannot delete this category: it has " + n + " menu item(s). Move or delete those items first.");
        categories.deleteById(id);
    }

    private void applyCategory(MenuCategory c, Requests.CategoryReq r) {
        c.setCategoryName(r.categoryName().trim());
        c.setDescription(r.description());
        c.setActive(r.active() == null || r.active());
    }

    // ---------- Menu items ----------
    public List<MenuItem> allItems() { return items.findAll(); }
    public MenuItem item(Long id) { return items.findById(id).orElseThrow(() -> ApiException.notFound("Menu item")); }

    public MenuItem createItem(Requests.MenuItemReq r) {
        if (items.existsByItemCodeIgnoreCase(r.itemCode().trim()))
            throw ApiException.conflict("Item code '" + r.itemCode().trim() + "' already exists");
        MenuItem i = new MenuItem();
        applyItem(i, r);
        return items.save(i);
    }

    public MenuItem updateItem(Long id, Requests.MenuItemReq r) {
        MenuItem i = item(id);
        if (items.existsByItemCodeIgnoreCase(r.itemCode().trim()) &&
                !i.getItemCode().equalsIgnoreCase(r.itemCode().trim()))
            throw ApiException.conflict("Item code '" + r.itemCode().trim() + "' already exists");
        applyItem(i, r);
        return items.save(i);
    }

    public void deleteItem(Long id) { item(id); items.deleteById(id); }

    private void applyItem(MenuItem i, Requests.MenuItemReq r) {
        i.setItemCode(r.itemCode().trim().toUpperCase());
        i.setItemName(r.itemName().trim());
        i.setCategory(category(r.categoryId()));
        i.setPrice(r.price());
        i.setDietaryLabel(r.dietaryLabel() == null || r.dietaryLabel().isBlank() ? "Regular" : r.dietaryLabel());
        i.setAvailabilityStatus(r.availabilityStatus() == null || r.availabilityStatus().isBlank() ? "AVAILABLE" : r.availabilityStatus().toUpperCase());
        i.setImageUrl(r.imageUrl() == null || r.imageUrl().isBlank() ? null : r.imageUrl().trim());
    }

    // ---------- Dining tables ----------
    public List<DiningTable> allTables() { return tables.findAll(); }
    public DiningTable table(Long id) { return tables.findById(id).orElseThrow(() -> ApiException.notFound("Dining table")); }

    public DiningTable createTable(Requests.DiningTableReq r) {
        if (tables.existsByTableNumberIgnoreCase(r.tableNumber().trim()))
            throw ApiException.conflict("Table number '" + r.tableNumber().trim() + "' already exists");
        DiningTable t = new DiningTable();
        applyTable(t, r);
        return tables.save(t);
    }

    public DiningTable updateTable(Long id, Requests.DiningTableReq r) {
        DiningTable t = table(id);
        if (tables.existsByTableNumberIgnoreCase(r.tableNumber().trim()) &&
                !t.getTableNumber().equalsIgnoreCase(r.tableNumber().trim()))
            throw ApiException.conflict("Table number '" + r.tableNumber().trim() + "' already exists");
        applyTable(t, r);
        return tables.save(t);
    }

    public void deleteTable(Long id) {
        table(id);
        if (reservations.existsByDiningTable_TableIdAndReservationDateGreaterThanEqualAndStatusNot(id, LocalDate.now(), "CANCELLED"))
            throw ApiException.conflict("Cannot delete this table: it has upcoming reservations. Cancel those reservations first, or set the table OUT_OF_SERVICE.");
        reservations.findByDiningTable_TableIdAndReservationDate(id, LocalDate.now());
        tables.deleteById(id);
    }

    private void applyTable(DiningTable t, Requests.DiningTableReq r) {
        t.setTableNumber(r.tableNumber().trim().toUpperCase());
        t.setSeatingCapacity(r.seatingCapacity());
        t.setSectionName(r.sectionName() == null || r.sectionName().isBlank() ? "Main Hall" : r.sectionName().trim());
        t.setTableStatus(r.tableStatus() == null || r.tableStatus().isBlank() ? "ACTIVE" : r.tableStatus().toUpperCase());
    }

    // ---------- Customers ----------
    public List<Customer> allCustomers() { return customers.findAll(); }
    public Customer customer(Long id) { return customers.findById(id).orElseThrow(() -> ApiException.notFound("Customer")); }

    public Customer createCustomer(Requests.CustomerReq r) {
        Customer c = new Customer(); applyCustomer(c, r); return customers.save(c);
    }

    public Customer updateCustomer(Long id, Requests.CustomerReq r) {
        Customer c = customer(id); applyCustomer(c, r); return customers.save(c);
    }

    public void deleteCustomer(Long id) {
        customer(id);
        if (reservations.existsByCustomer_CustomerIdAndReservationDateGreaterThanEqualAndStatusNot(id, LocalDate.now(), "CANCELLED"))
            throw ApiException.conflict("Cannot delete this customer: they have upcoming reservations. Cancel those reservations first.");
        customers.deleteById(id);
    }

    private void applyCustomer(Customer c, Requests.CustomerReq r) {
        c.setCustomerName(r.customerName().trim());
        c.setPhone(r.phone().trim());
        c.setEmail(r.email() == null || r.email().isBlank() ? null : r.email().trim());
        c.setNotes(r.notes());
    }
}
