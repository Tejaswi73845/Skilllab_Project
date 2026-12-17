package com.restaurant.controller;
import com.restaurant.dto.*;
import com.restaurant.service.MasterDataService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/customers")
public class CustomerController {
    private final MasterDataService svc;
    public CustomerController(MasterDataService svc) { this.svc = svc; }
    @GetMapping public List<Responses.CustomerRes> all() { return svc.allCustomers().stream().map(Responses.CustomerRes::of).toList(); }
    @GetMapping("/{id}") public Responses.CustomerRes one(@PathVariable Long id) { return Responses.CustomerRes.of(svc.customer(id)); }
    @PostMapping public ResponseEntity<Responses.CustomerRes> create(@Valid @RequestBody Requests.CustomerReq r) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Responses.CustomerRes.of(svc.createCustomer(r))); }
    @PutMapping("/{id}") public Responses.CustomerRes update(@PathVariable Long id, @Valid @RequestBody Requests.CustomerReq r) {
        return Responses.CustomerRes.of(svc.updateCustomer(id, r)); }
    @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id) { svc.deleteCustomer(id); return ResponseEntity.noContent().build(); }
}
