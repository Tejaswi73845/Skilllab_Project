package com.restaurant.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "menu_items")
public class MenuItem {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long menuItemId;
    @Column(nullable = false, unique = true, length = 30)
    private String itemCode;
    @Column(nullable = false, length = 120)
    private String itemName;
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private MenuCategory category;
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;
    @Column(length = 40)
    private String dietaryLabel = "Regular";
    @Column(nullable = false, length = 20)
    private String availabilityStatus = "AVAILABLE";
    @Column(length = 500)
    private String imageUrl;

    public Long getMenuItemId() { return menuItemId; }
    public void setMenuItemId(Long v) { this.menuItemId = v; }
    public String getItemCode() { return itemCode; }
    public void setItemCode(String v) { this.itemCode = v; }
    public String getItemName() { return itemName; }
    public void setItemName(String v) { this.itemName = v; }
    public MenuCategory getCategory() { return category; }
    public void setCategory(MenuCategory v) { this.category = v; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal v) { this.price = v; }
    public String getDietaryLabel() { return dietaryLabel; }
    public void setDietaryLabel(String v) { this.dietaryLabel = v; }
    public String getAvailabilityStatus() { return availabilityStatus; }
    public void setAvailabilityStatus(String v) { this.availabilityStatus = v; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String v) { this.imageUrl = v; }
}
