package com.restaurant.service;

import com.restaurant.dto.Requests;
import com.restaurant.entity.WaitlistEntry;
import com.restaurant.exception.ApiException;
import com.restaurant.repository.WaitlistRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

@Service
@Transactional
public class WaitlistService {
    private static final Set<String> STATUSES = Set.of("WAITING", "SEATED", "CANCELLED");

    private final WaitlistRepository repo;
    private final SettingsService settings;

    public WaitlistService(WaitlistRepository repo, SettingsService settings) {
        this.repo = repo; this.settings = settings;
    }

    @Transactional(readOnly = true)
    public List<WaitlistEntry> all(LocalDate date) {
        return date == null ? repo.findAll().stream()
                .sorted(java.util.Comparator.comparing(WaitlistEntry::getReservationDate).thenComparing(WaitlistEntry::getStartTime)).toList()
                : repo.findByReservationDateOrderByStartTimeAsc(date);
    }

    public WaitlistEntry create(Requests.WaitlistReq r) {
        if (r.reservationDate().isBefore(LocalDate.now()))
            throw ApiException.badRequest("Waitlist date cannot be in the past");
        if (r.startTime().isBefore(settings.getOpenTime()) || !r.startTime().isBefore(settings.getCloseTime()))
            throw ApiException.badRequest("Waitlist time must be within opening hours " + settings.getOpenTime() + "–" + settings.getCloseTime());
        WaitlistEntry w = new WaitlistEntry();
        w.setCustomerName(r.customerName().trim());
        w.setPhone(r.phone().trim());
        w.setReservationDate(r.reservationDate());
        w.setStartTime(r.startTime());
        w.setGuestCount(r.guestCount());
        w.setNotes(r.notes());
        return repo.save(w);
    }

    public WaitlistEntry setStatus(Long id, String status) {
        WaitlistEntry w = repo.findById(id).orElseThrow(() -> ApiException.notFound("Waitlist entry"));
        String s = status.trim().toUpperCase();
        if (!STATUSES.contains(s)) throw ApiException.badRequest("Invalid waitlist status '" + status + "'. Use WAITING, SEATED or CANCELLED");
        w.setStatus(s);
        return repo.save(w);
    }

    public void delete(Long id) {
        if (!repo.existsById(id)) throw ApiException.notFound("Waitlist entry");
        repo.deleteById(id);
    }
}
