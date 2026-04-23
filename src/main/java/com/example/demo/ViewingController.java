package com.example.demo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
@RestController
@RequestMapping("/api/viewings")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.OPTIONS})
public class ViewingController {
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @PostMapping
    public ResponseEntity<?> bookViewing(@RequestBody Map<String, Object> data) {
        String sql = "INSERT INTO VIEWING (customer_id, agent_id, property_id, view_date) VALUES (?, ?, ?, ?)";
        try {
            jdbcTemplate.update(sql,
                Integer.parseInt(data.get("customer_id").toString()),
                Integer.parseInt(data.get("agent_id").toString()),
                Integer.parseInt(data.get("property_id").toString()),
                data.get("view_date").toString().replace("T", " ")
            );
            return ResponseEntity.ok().body(Map.of("message", "Đặt lịch thành công!"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi đặt lịch: " + e.getMessage()));
        }
    }
    @GetMapping("/history")
    public ResponseEntity<?> getViewingHistory(@RequestParam(required = false, defaultValue = "999") int userId) {
        String sql = "SELECT v.viewing_id, v.view_date, v.status, v.feedback, " +
                     "p.type, p.price, " +
                     "addr.street_address, addr.ward_district, addr.city_province, " +
                     "agent_info.name AS agent_name " +
                     "FROM VIEWING v " +
                     "JOIN PROPERTY p ON v.property_id = p.property_id " +
                     "LEFT JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                     "JOIN AGENT a ON v.agent_id = a.person_id " +
                     "JOIN PERSON agent_info ON a.person_id = agent_info.person_id " +
                     "WHERE v.customer_id = ? " +
                     "ORDER BY v.view_date DESC";
        try {
            List<Map<String, Object>> history = jdbcTemplate.queryForList(sql, userId);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lấy lịch sử: " + e.getMessage()));
        }
    }
    @GetMapping("/agent-schedule")
    public ResponseEntity<?> getAgentSchedule(@RequestParam int agentId) {
        String sql = "SELECT v.viewing_id, v.view_date, v.status, v.feedback, " +
                     "p.property_id, p.type, p.price, " +
                     "addr.street_address, addr.ward_district, addr.city_province, " +
                     "cust_info.name AS customer_name, cust_phone.phone_number AS customer_phone " +
                     "FROM VIEWING v " +
                     "JOIN PROPERTY p ON v.property_id = p.property_id " +
                     "LEFT JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                     "JOIN PERSON cust_info ON v.customer_id = cust_info.person_id " +
                     "LEFT JOIN PHONE_NUM cust_phone ON cust_info.person_id = cust_phone.person_id " +
                     "WHERE v.agent_id = ? " +
                     "ORDER BY v.view_date DESC";
        try {
            List<Map<String, Object>> schedule = jdbcTemplate.queryForList(sql, agentId);
            return ResponseEntity.ok(schedule);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lấy lịch làm việc: " + e.getMessage()));
        }
    }
    @PutMapping("/{id}")
    public ResponseEntity<?> updateViewing(@PathVariable int id, @RequestBody Map<String, Object> data) {
        String sql = "UPDATE VIEWING SET status = ?, feedback = ISNULL(?, feedback) WHERE viewing_id = ?";
        try {
            jdbcTemplate.update(sql,
                data.get("status").toString(),
                data.get("feedback") != null ? data.get("feedback").toString() : null,
                id
            );
            return ResponseEntity.ok().body(Map.of("message", "Cập nhật lịch sử thành công!"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi cập nhật lịch sử: " + e.getMessage()));
        }
    }
}