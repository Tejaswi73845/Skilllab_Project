package com.restaurant.repository;

import com.restaurant.entity.NotificationItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<NotificationItem, Long> {
    List<NotificationItem> findTop30ByOrderByCreatedAtDesc();
    long countByIsReadFalse();
}
