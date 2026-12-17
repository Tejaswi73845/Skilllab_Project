package com.restaurant.controller;
import com.restaurant.dto.*;
import com.restaurant.service.MasterDataService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/menu-categories")
public class MenuCategoryController {
    private final MasterDataService svc;
    public MenuCategoryController(MasterDataService svc) { this.svc = svc; }
    @GetMapping public List<Responses.CategoryRes> all() { return svc.allCategories().stream().map(Responses.CategoryRes::of).toList(); }
    @GetMapping("/{id}") public Responses.CategoryRes one(@PathVariable Long id) { return Responses.CategoryRes.of(svc.category(id)); }
    @PostMapping public ResponseEntity<Responses.CategoryRes> create(@Valid @RequestBody Requests.CategoryReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.CategoryRes.of(svc.createCategory(r))); }
    @PutMapping("/{id}") public Responses.CategoryRes update(@PathVariable Long id, @Valid @RequestBody Requests.CategoryReq r) {
        return Responses.CategoryRes.of(svc.updateCategory(id, r)); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { svc.deleteCategory(id); return ResponseEntity.noContent().build(); }
}
