package com.restaurant.repository;
import com.restaurant.entity.DiningTable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface DiningTableRepository extends JpaRepository<DiningTable, Long> {
    boolean existsByTableNumberIgnoreCase(String tableNumber);
    List<DiningTable> findByTableStatus(String tableStatus);
}
