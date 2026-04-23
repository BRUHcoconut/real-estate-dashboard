package com.example.demo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
@RestController
@RequestMapping("/api/agents")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE})
public class AgentController {
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @GetMapping
    public ResponseEntity<?> getAllAgents() {
        String sql = "SELECT a.person_id AS agent_id, " +
                     "a.years_experience AS years_of_experience, " +
                     "a.rating, " +
                     "p.name AS person_name, " +
                     "e.email_address AS email, " +
                     "ph.phone_number AS phone " +
                     "FROM AGENT a " +
                     "JOIN PERSON p ON a.person_id = p.person_id " +
                     "LEFT JOIN EMAIL e ON p.person_id = e.person_id " +
                     "LEFT JOIN PHONE_NUM ph ON p.person_id = ph.person_id";
        try {
            List<Map<String, Object>> agents = jdbcTemplate.queryForList(sql);
            return ResponseEntity.ok(agents);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi: " + e.getMessage()));
        }
    }
    @PostMapping
    public ResponseEntity<?> addAgent(@RequestBody Map<String, Object> data) {
        try {
            Object requesterIdObj = data.get("requesterId");
            if (requesterIdObj == null) return ResponseEntity.status(403).body(Map.of("error", "Yêu cầu phải có requesterId."));
            int requesterId = Integer.parseInt(requesterIdObj.toString());
            String role = jdbcTemplate.queryForObject("SELECT account_role FROM ACCOUNT WHERE person_id = ?", String.class, requesterId);
            if (!"admin".equals(role)) {
                return ResponseEntity.status(403).body(Map.of("error", "Bạn không có quyền thực hiện thao tác này. Chỉ Admin mới được thêm Agent."));
            }
            String name = data.get("name").toString();
            Integer personId;
            try {
                jdbcTemplate.update("INSERT INTO PERSON (name) VALUES (?)", name);
            } catch (Exception e) {
                personId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(person_id), 0) + 1 FROM PERSON", Integer.class);
                jdbcTemplate.update("INSERT INTO PERSON (person_id, name) VALUES (?, ?)", personId, name);
            }
            personId = jdbcTemplate.queryForObject("SELECT MAX(person_id) FROM PERSON", Integer.class);
            int exp = data.get("years_of_experience") != null ? Integer.parseInt(data.get("years_of_experience").toString()) : 0;
            double rating = data.get("rating") != null ? Double.parseDouble(data.get("rating").toString()) : 5.0;
            jdbcTemplate.update("INSERT INTO AGENT (person_id, years_experience, rating) VALUES (?, ?, ?)", personId, exp, rating);
            if (data.get("phone") != null && !data.get("phone").toString().trim().isEmpty()) {
                Integer phoneId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(phone_id), 0) + 1 FROM PHONE_NUM", Integer.class);
                jdbcTemplate.update("INSERT INTO PHONE_NUM (phone_id, person_id, phone_number, phone_type, country_code) VALUES (?, ?, ?, 'mobile', '+84')", phoneId, personId, data.get("phone").toString());
            }
            if (data.get("email") != null && !data.get("email").toString().trim().isEmpty()) {
                Integer emailId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(email_id), 0) + 1 FROM EMAIL", Integer.class);
                jdbcTemplate.update("INSERT INTO EMAIL (email_id, person_id, email_address, email_type) VALUES (?, ?, ?, 'work')", emailId, personId, data.get("email").toString());
            }
            return ResponseEntity.ok(Map.of("message", "Thêm Agent thành công!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi Server: " + e.getMessage()));
        }
    }
    @PutMapping("/{id}")
    public ResponseEntity<?> updateAgent(@PathVariable int id, @RequestBody Map<String, Object> data) {
        try {
            Object requesterIdObj = data.get("requesterId");
            if (requesterIdObj == null) return ResponseEntity.status(403).body(Map.of("error", "Yêu cầu phải có requesterId."));
            int requesterId = Integer.parseInt(requesterIdObj.toString());
            String role = jdbcTemplate.queryForObject("SELECT account_role FROM ACCOUNT WHERE person_id = ?", String.class, requesterId);
            if (!"admin".equals(role)) {
                return ResponseEntity.status(403).body(Map.of("error", "Chỉ Admin mới được sửa Agent."));
            }
            if (data.containsKey("name")) {
                jdbcTemplate.update("UPDATE PERSON SET name = ? WHERE person_id = ?", data.get("name").toString(), id);
            }
            if (data.containsKey("years_of_experience") || data.containsKey("rating")) {
                Object exp = data.get("years_of_experience");
                Object rating = data.get("rating");
                if (exp != null && !exp.toString().isEmpty()) jdbcTemplate.update("UPDATE AGENT SET years_experience = ? WHERE person_id = ?", Integer.parseInt(exp.toString()), id);
                if (rating != null && !rating.toString().isEmpty()) jdbcTemplate.update("UPDATE AGENT SET rating = ? WHERE person_id = ?", Double.parseDouble(rating.toString()), id);
            }
            if (data.containsKey("phone")) {
                jdbcTemplate.update("DELETE FROM PHONE_NUM WHERE person_id = ?", id);
                if (data.get("phone") != null && !data.get("phone").toString().trim().isEmpty()) {
                    Integer phoneId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(phone_id), 0) + 1 FROM PHONE_NUM", Integer.class);
                    jdbcTemplate.update("INSERT INTO PHONE_NUM (phone_id, person_id, phone_number, phone_type, country_code) VALUES (?, ?, ?, 'mobile', '+84')", phoneId, id, data.get("phone").toString());
                }
            }
            if (data.containsKey("email")) {
                jdbcTemplate.update("DELETE FROM EMAIL WHERE person_id = ?", id);
                if (data.get("email") != null && !data.get("email").toString().trim().isEmpty()) {
                    Integer emailId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(email_id), 0) + 1 FROM EMAIL", Integer.class);
                    jdbcTemplate.update("INSERT INTO EMAIL (email_id, person_id, email_address, email_type) VALUES (?, ?, ?, 'work')", emailId, id, data.get("email").toString());
                }
            }
            return ResponseEntity.ok(Map.of("message", "Cập nhật Agent thành công!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi Server: " + e.getMessage()));
        }
    }
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteAgent(@PathVariable int id, @RequestBody Map<String, Object> data) {
        try {
            Object requesterIdObj = data.get("requesterId");
            if (requesterIdObj == null) return ResponseEntity.status(403).body(Map.of("error", "Yêu cầu phải có requesterId."));
            int requesterId = Integer.parseInt(requesterIdObj.toString());
            String role = jdbcTemplate.queryForObject("SELECT account_role FROM ACCOUNT WHERE person_id = ?", String.class, requesterId);
            if (!"admin".equals(role)) {
                return ResponseEntity.status(403).body(Map.of("error", "Chỉ Admin mới được xóa Agent."));
            }
            Integer contractCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM CONTRACT WHERE agent_id = ?", Integer.class, id);
            Integer viewingCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM VIEWING WHERE agent_id = ?", Integer.class, id);
            if ((contractCount != null && contractCount > 0) || (viewingCount != null && viewingCount > 0)) {
                return ResponseEntity.status(409).body(Map.of("error", "Không thể xóa Chuyên viên này vì họ đang được gắn với Hợp đồng hoặc Lịch xem nhà!"));
            }
            jdbcTemplate.update("DELETE FROM AGENT WHERE person_id = ?", id);
            return ResponseEntity.ok(Map.of("message", "Xóa Agent thành công!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi Server: " + e.getMessage()));
        }
    }
}