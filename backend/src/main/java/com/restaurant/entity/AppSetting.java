package com.restaurant.entity;

import jakarta.persistence.*;

/** Key/value staff settings (opening hours, max duration, restaurant name). */
@Entity
@Table(name = "settings")
public class AppSetting {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long settingId;
    @Column(name = "setting_key", nullable = false, unique = true, length = 60)
    private String settingKey;
    @Column(nullable = false, length = 255)
    private String settingValue;

    public Long getSettingId() { return settingId; }
    public void setSettingId(Long v) { this.settingId = v; }
    public String getSettingKey() { return settingKey; }
    public void setSettingKey(String v) { this.settingKey = v; }
    public String getSettingValue() { return settingValue; }
    public void setSettingValue(String v) { this.settingValue = v; }
}
