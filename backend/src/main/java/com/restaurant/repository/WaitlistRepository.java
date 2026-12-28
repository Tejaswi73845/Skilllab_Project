package com.restaurant.repository;

import com.restaurant.entity.WaitlistEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface WaitlistRepository extends JpaRepository<WaitlistEntry, Long> {
    List<WaitlistEntry> findByReservationDateOrderByStartTimeAsc(LocalDate date);
}
