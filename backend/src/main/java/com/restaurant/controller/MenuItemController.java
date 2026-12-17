package com.restaurant.controller;
import com.restaurant.dto.*;
import com.restaurant.service.MasterDataService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/menu-items")
public class MenuItemController {
    private final MasterDataService svc;
    public MenuItemController(MasterDataService svc) { this.svc = svc; }
    @GetMapping public List<Responses.MenuItemRes> all() { return svc.allItems().stream().map(Responses.MenuItemRes::of).toList(); }
    @GetMapping("/{id}") public Responses.MenuItemRes one(@PathVariable Long id) { return Responses.MenuItemRes.of(svc.item(id)); }
    @PostMapping public ResponseEntity<Responses.MenuItemRes> create(@Valid @RequestBody Requests.MenuItemReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.MenuItemRes.of(svc.createItem(r))); }
    @PutMapping("/{id}") public Responses.MenuItemRes update(@PathVariable Long id, @Valid @RequestBody Requests.MenuItemReq r) {
        return Responses.MenuItemRes.of(svc.updateItem(id, r)); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { svc.deleteItem(id); return ResponseEntity.noContent().build(); }
}
