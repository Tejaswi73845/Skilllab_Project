package com.restaurant.controller;
import com.restaurant.dto.*;
import com.restaurant.service.MasterDataService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/dining-tables")
public class DiningTableController {
    private final MasterDataService svc;
    public DiningTableController(MasterDataService svc) { this.svc = svc; }
    @GetMapping public List<Responses.DiningTableRes> all() { return svc.allTables().stream().map(Responses.DiningTableRes::of).toList(); }
    @GetMapping("/{id}") public Responses.DiningTableRes one(@PathVariable Long id) { return Responses.DiningTableRes.of(svc.table(id)); }
    @PostMapping public ResponseEntity<Responses.DiningTableRes> create(@Valid @RequestBody Requests.DiningTableReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.DiningTableRes.of(svc.createTable(r))); }
    @PutMapping("/{id}") public Responses.DiningTableRes update(@PathVariable Long id, @Valid @RequestBody Requests.DiningTableReq r) {
        return Responses.DiningTableRes.of(svc.updateTable(id, r)); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { svc.deleteTable(id); return ResponseEntity.noContent().build(); }
}
