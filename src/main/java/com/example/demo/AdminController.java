package com.example.demo;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.OPTIONS})
public class AdminController {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @GetMapping("/stats")
    public ResponseEntity<?> getDashboardStats(@RequestParam int requesterId) {
        try {

            String role = jdbcTemplate.queryForObject("SELECT account_role FROM ACCOUNT WHERE person_id = ?", String.class, requesterId);
            if (!"admin".equals(role)) {
                return ResponseEntity.status(403).body(Map.of("error", "Chỉ Admin mới có quyền xem thống kê."));
            }

            Integer totalProperties = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM PROPERTY", Integer.class);
            Integer totalAgents = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM AGENT", Integer.class);
            Integer totalCustomers = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM CUSTOMER", Integer.class);
            Integer pendingViewings = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM VIEWING WHERE status IS NULL OR status = 'Chờ xác nhận' OR status = 'pending'", Integer.class);

            return ResponseEntity.ok(Map.of(
                "totalProperties", totalProperties != null ? totalProperties : 0,
                "totalAgents", totalAgents != null ? totalAgents : 0,
                "totalCustomers", totalCustomers != null ? totalCustomers : 0,
                "pendingViewings", pendingViewings != null ? pendingViewings : 0
            ));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lấy thống kê: " + e.getMessage()));
        }
    }
}
