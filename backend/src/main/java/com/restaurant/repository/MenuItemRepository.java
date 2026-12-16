package com.restaurant.repository;
import com.restaurant.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    boolean existsByItemCodeIgnoreCase(String itemCode);
    List<MenuItem> findByCategory_CategoryId(Long categoryId);
    long countByCategory_CategoryId(Long categoryId);
}
