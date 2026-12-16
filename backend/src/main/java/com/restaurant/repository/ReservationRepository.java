package com.restaurant.repository;
import com.restaurant.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findByReservationDateOrderByStartTimeAsc(LocalDate date);
    List<Reservation> findByReservationDateAndStatus(LocalDate date, String status);
    List<Reservation> findByStatus(String status);
    List<Reservation> findByDiningTable_TableIdAndReservationDate(Long tableId, LocalDate date);
    List<Reservation> findByCustomer_CustomerId(Long customerId);
    boolean existsByDiningTable_TableIdAndReservationDateGreaterThanEqualAndStatusNot(Long tableId, LocalDate date, String status);
    boolean existsByCustomer_CustomerIdAndReservationDateGreaterThanEqualAndStatusNot(Long customerId, LocalDate date, String status);
    long countByReservationDateAndStatusNot(LocalDate date, String status);
    long countByReservationDateAndStatus(LocalDate date, String status);
}
