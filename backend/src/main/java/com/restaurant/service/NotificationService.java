package com.restaurant.service;

import com.restaurant.dto.Responses;
import com.restaurant.entity.NotificationItem;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@Transactional
public class NotificationService {
    private final NotificationRepository repo;

    public NotificationService(NotificationRepository repo) { this.repo = repo; }

    /** Called from ReservationService in the same transaction as the change itself. */
    public void notify(String type, String title, String message, String reservationCode) {
        NotificationItem n = new NotificationItem();
        n.setType(type); n.setTitle(title); n.setMessage(message); n.setReservationCode(reservationCode);
        repo.save(n);
    }

    @Transactional(readOnly = true)
    public List<Responses.NotificationRes> latest() {
        return repo.findTop30ByOrderByCreatedAtDesc().stream().map(Responses.NotificationRes::of).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        return Map.of("unread", repo.countByIsReadFalse(), "items", latest());
    }

    public void markRead(Long id) {
        NotificationItem n = repo.findById(id).orElseThrow(() -> ApiException.notFound("Notification"));
        n.setRead(true);
        repo.save(n);
    }

    public int markAllRead() {
        List<NotificationItem> unread = repo.findTop30ByOrderByCreatedAtDesc().stream().filter(n -> !n.isRead()).toList();
        // Top-30 window is what the UI shows; mark those read.
        unread.forEach(n -> n.setRead(true));
        repo.saveAll(unread);
        return unread.size();
    }
}
