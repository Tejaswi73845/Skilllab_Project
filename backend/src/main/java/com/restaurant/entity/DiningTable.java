package com.restaurant.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "dining_tables")
public class DiningTable {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long tableId;
    @Column(nullable = false, unique = true, length = 20)
    private String tableNumber;
    @Column(nullable = false)
    private int seatingCapacity;
    @Column(length = 60)
    private String sectionName = "Main Hall";
    @Column(nullable = false, length = 20)
    private String tableStatus = "ACTIVE"; // ACTIVE | OUT_OF_SERVICE

    public Long getTableId() { return tableId; }
    public void setTableId(Long v) { this.tableId = v; }
    public String getTableNumber() { return tableNumber; }
    public void setTableNumber(String v) { this.tableNumber = v; }
    public int getSeatingCapacity() { return seatingCapacity; }
    public void setSeatingCapacity(int v) { this.seatingCapacity = v; }
    public String getSectionName() { return sectionName; }
    public void setSectionName(String v) { this.sectionName = v; }
    public String getTableStatus() { return tableStatus; }
    public void setTableStatus(String v) { this.tableStatus = v; }
}
