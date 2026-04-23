package com.example.demo;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import java.util.List;
import javax.sql.DataSource;
import java.sql.*;
import java.util.Map;
import java.math.BigDecimal;
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.OPTIONS})
public class UserController {
    @Autowired
    private DataSource dataSource;
    @PostMapping("/signup")
    public ResponseEntity<?> signUp(@RequestBody Map<String, String> data) {
        try (Connection conn = dataSource.getConnection();
             CallableStatement stmt = conn.prepareCall("{call sp_SignUp(?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {
            stmt.setString(1, data.get("name"));
            stmt.setString(2, data.get("username"));
            stmt.setString(3, data.get("password"));
            stmt.setString(4, "customer");
            stmt.setString(5, data.get("email"));
            stmt.setString(6, data.get("phone"));
            stmt.setString(7, "+84");
            stmt.setNull(8, Types.INTEGER);
            stmt.setBigDecimal(9, new BigDecimal("0"));
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return ResponseEntity.ok(rs.getString("message"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Lỗi SQL: " + e.getMessage());
        }
        return ResponseEntity.badRequest().body("Thất bại");
    }
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> data) {
        String sql = "SELECT * FROM ACCOUNT WHERE username = ? AND password_hash = ?";
        try (Connection conn = dataSource.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, data.get("username"));
            stmt.setString(2, data.get("password"));
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return ResponseEntity.ok("Đăng nhập thành công! Chào " + rs.getString("username"));
            } else {
                return ResponseEntity.status(401).body("Sai tài khoản hoặc mật khẩu!");
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Lỗi SQL: " + e.getMessage());
        }
    }
    @Autowired
    private JdbcTemplate jdbcTemplate;
@GetMapping("/properties")
    public List<Map<String, Object>> getAllProperties() {
        String sql = "SELECT p.*, a.street_address, a.ward_district, a.city_province " +
                     "FROM PROPERTY p " +
                     "LEFT JOIN ADDRESS a ON p.address_id = a.address_id " +
                     "WHERE p.status IS NULL OR p.status != 'hidden'";
        return jdbcTemplate.queryForList(sql);
    }
    @PostMapping("/properties")
    public ResponseEntity<?> addProperty(@RequestBody Map<String, Object> data) {
        try {
            String sqlAddress = "INSERT INTO ADDRESS (street_address, ward_district, city_province) VALUES (?, ?, ?)";
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(sqlAddress, Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, (String) data.get("street"));
                ps.setString(2, (String) data.get("district"));
                ps.setString(3, (String) data.get("city"));
                return ps;
            }, keyHolder);
            int newAddressId = keyHolder.getKey().intValue();
            String sqlProperty = "INSERT INTO PROPERTY (type, status, area, price, description, address_id, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)";
            KeyHolder propKeyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(sqlProperty, Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, (String) data.get("type"));
                ps.setString(2, "available");
                ps.setObject(3, data.get("area"));
                ps.setObject(4, data.get("price"));
                ps.setString(5, (String) data.get("description"));
                ps.setInt(6, newAddressId);
                ps.setString(7, data.containsKey("image_url") ? (String) data.get("image_url") : null);
                return ps;
            }, propKeyHolder);
            int newPropertyId = propKeyHolder.getKey().intValue();
            Object rawOwnerId = data.get("owner_id");
            if (rawOwnerId != null) {
                int ownerId = Integer.parseInt(rawOwnerId.toString());
                Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM OWNER WHERE person_id = ?", Integer.class, ownerId);
                if (count != null && count == 0) {
                    jdbcTemplate.update("INSERT INTO OWNER (person_id) VALUES (?)", ownerId);
                }
                jdbcTemplate.update("INSERT INTO PROP_OWN (property_id, person_id, start_date) VALUES (?, ?, GETDATE())", newPropertyId, ownerId);
            }
            return ResponseEntity.ok().body(Map.of("message", "Đã thêm Bất động sản và gán Chủ sở hữu thành công!", "property_id", newPropertyId));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lưu dữ liệu: " + e.getMessage()));
        }
    }
    @DeleteMapping("/properties/{id}")
    public ResponseEntity<?> deleteProperty(@PathVariable("id") int id) {
        String sql = "DELETE FROM PROPERTY WHERE property_id = ?";
        try {
            int rowsAffected = jdbcTemplate.update(sql, id);
            if (rowsAffected > 0) {
                return ResponseEntity.ok().body(Map.of("message", "Đã xóa thành công!"));
            } else {
                return ResponseEntity.status(404).body(Map.of("error", "Không tìm thấy BĐS này!"));
            }
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi SQL: " + e.getMessage()));
        }
    }
    @GetMapping("/properties/owned")
    public ResponseEntity<?> getOwnedProperties(@RequestParam("userId") int userId) {
        String sql = "SELECT p.*, a.street_address, a.ward_district, a.city_province " +
                     "FROM PROPERTY p " +
                     "JOIN ADDRESS a ON p.address_id = a.address_id " +
                     "JOIN PROP_OWN po ON p.property_id = po.property_id " +
                     "WHERE po.person_id = ? AND po.end_date IS NULL";
        try {
            List<Map<String, Object>> list = jdbcTemplate.queryForList(sql, userId);
            return ResponseEntity.ok(list);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi tải tài sản của tôi: " + e.getMessage()));
        }
    }
    @PutMapping("/properties/{id}")
    public ResponseEntity<?> updateProperty(@PathVariable("id") int id, @RequestBody Map<String, Object> data) {
        try {
            if (data.containsKey("userId")) {
                int userId = Integer.parseInt(data.get("userId").toString());
                String checkOwnerSql = "SELECT COUNT(*) FROM PROP_OWN WHERE property_id = ? AND person_id = ?";
                Integer count = jdbcTemplate.queryForObject(checkOwnerSql, Integer.class, id, userId);
                if (count == null || count == 0) {
                    List<String> roles = jdbcTemplate.queryForList("SELECT account_role FROM ACCOUNT WHERE person_id = ?", String.class, userId);
                    if (roles.isEmpty() || !"admin".equals(roles.get(0))) {
                         return ResponseEntity.status(403).body(Map.of("error", "Không có quyền sửa Bất động sản này!"));
                    }
                }
            }
            if (data.containsKey("street") || data.containsKey("district") || data.containsKey("city")) {
                String sqlCheck = "SELECT address_id FROM PROPERTY WHERE property_id = ?";
                List<Integer> addressIds = jdbcTemplate.queryForList(sqlCheck, Integer.class, id);
                Integer addressId = addressIds.isEmpty() ? null : addressIds.get(0);
                if (addressId != null) {
                    if (data.containsKey("street") && data.get("street") != null) jdbcTemplate.update("UPDATE ADDRESS SET street_address = ? WHERE address_id = ?", data.get("street").toString(), addressId);
                    if (data.containsKey("district") && data.get("district") != null) jdbcTemplate.update("UPDATE ADDRESS SET ward_district = ? WHERE address_id = ?", data.get("district").toString(), addressId);
                    if (data.containsKey("city") && data.get("city") != null) jdbcTemplate.update("UPDATE ADDRESS SET city_province = ? WHERE address_id = ?", data.get("city").toString(), addressId);
                } else {
                    String sqlInsertAddress = "INSERT INTO ADDRESS (street_address, ward_district, city_province) VALUES (?, ?, ?)";
                    KeyHolder keyHolder = new GeneratedKeyHolder();
                    jdbcTemplate.update(connection -> {
                        PreparedStatement ps = connection.prepareStatement(sqlInsertAddress, Statement.RETURN_GENERATED_KEYS);
                        ps.setString(1, data.get("street") != null ? data.get("street").toString() : "");
                        ps.setString(2, data.get("district") != null ? data.get("district").toString() : "");
                        ps.setString(3, data.get("city") != null ? data.get("city").toString() : "");
                        return ps;
                    }, keyHolder);
                    if (keyHolder.getKey() != null) {
                        addressId = keyHolder.getKey().intValue();
                        jdbcTemplate.update("UPDATE PROPERTY SET address_id = ? WHERE property_id = ?", addressId, id);
                    }
                }
            }
            if (data.containsKey("type") && data.get("type") != null) jdbcTemplate.update("UPDATE PROPERTY SET type = ? WHERE property_id = ?", data.get("type").toString(), id);
            if (data.containsKey("status") && data.get("status") != null) jdbcTemplate.update("UPDATE PROPERTY SET status = ? WHERE property_id = ?", data.get("status").toString(), id);
            if (data.containsKey("area") && data.get("area") != null) jdbcTemplate.update("UPDATE PROPERTY SET area = ? WHERE property_id = ?", data.get("area").toString(), id);
            if (data.containsKey("price") && data.get("price") != null) jdbcTemplate.update("UPDATE PROPERTY SET price = ? WHERE property_id = ?", data.get("price").toString(), id);
            if (data.containsKey("description") && data.get("description") != null) jdbcTemplate.update("UPDATE PROPERTY SET description = ? WHERE property_id = ?", data.get("description").toString(), id);
            if (data.containsKey("image_url")) jdbcTemplate.update("UPDATE PROPERTY SET image_url = ? WHERE property_id = ?", data.get("image_url"), id);
            return ResponseEntity.ok().body(Map.of("message", "Cập nhật bản ghi thành công!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi cập nhật: " + e.getMessage()));
        }
    }
    @GetMapping("/properties/{id}/history")
    public ResponseEntity<?> getPropertyHistory(@PathVariable int id) {
        try (Connection conn = dataSource.getConnection();
             CallableStatement stmt = conn.prepareCall("{call sp_GetPropertyHistory(?)}")) {
            stmt.setInt(1, id);
            boolean hasResults = stmt.execute();
            Map<String, Object> result = new java.util.HashMap<>();
            int rsIndex = 1;
            while (hasResults) {
                try (ResultSet rs = stmt.getResultSet()) {
                    List<Map<String, Object>> list = new java.util.ArrayList<>();
                    java.sql.ResultSetMetaData md = rs.getMetaData();
                    int columns = md.getColumnCount();
                    while (rs.next()) {
                        Map<String, Object> row = new java.util.HashMap<>();
                        for (int i = 1; i <= columns; ++i) {
                            row.put(md.getColumnLabel(i), rs.getObject(i));
                        }
                        list.add(row);
                    }
                    if (rsIndex == 1) result.put("propertyInfo", list.isEmpty() ? null : list.get(0));
                    else if (rsIndex == 2) result.put("ownershipTimeline", list);
                    else if (rsIndex == 3) result.put("contractHistory", list);
                    else if (rsIndex == 4) result.put("paymentBreakdown", list);
                    else if (rsIndex == 5) result.put("viewingHistory", list);
                }
                rsIndex++;
                hasResults = stmt.getMoreResults();
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lấy lịch sử BĐS: " + e.getMessage()));
        }
    }
    @GetMapping("/customers/search")
    public ResponseEntity<?> searchCustomer(@RequestParam String searchBy, @RequestParam String searchTerm) {
        try (Connection conn = dataSource.getConnection();
             CallableStatement stmt = conn.prepareCall("{call sp_LookupUser(?, ?)}")) {
            stmt.setString(1, searchBy);
            stmt.setString(2, searchTerm);
            boolean hasResults = stmt.execute();
            Map<String, Object> result = new java.util.HashMap<>();
            int rsIndex = 1;
            while (hasResults) {
                try (ResultSet rs = stmt.getResultSet()) {
                    List<Map<String, Object>> list = new java.util.ArrayList<>();
                    java.sql.ResultSetMetaData md = rs.getMetaData();
                    int columns = md.getColumnCount();
                    while (rs.next()) {
                        Map<String, Object> row = new java.util.HashMap<>();
                        for (int i = 1; i <= columns; ++i) {
                            row.put(md.getColumnLabel(i), rs.getObject(i));
                        }
                        list.add(row);
                    }
                    if (rsIndex == 1) result.put("users", list);
                    else if (rsIndex == 2) result.put("properties", list);
                }
                rsIndex++;
                hasResults = stmt.getMoreResults();
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi tra cứu: " + e.getMessage()));
        }
    }
    @GetMapping("/users/{id}")
    public ResponseEntity<?> getUserProfile(@PathVariable int id) {
        try {
            jdbcTemplate.execute("IF COL_LENGTH('PHONE_NUM', 'phone_number') IS NULL ALTER TABLE PHONE_NUM ADD phone_number VARCHAR(20)");
        } catch (Exception ignored) {}
        String sqlPerson = "SELECT p.name, a.username FROM PERSON p JOIN ACCOUNT a ON p.person_id = a.person_id WHERE p.person_id = ?";
        String sqlEmail = "SELECT email_address FROM EMAIL WHERE person_id = ?";
        String sqlPhone = "SELECT phone_number FROM PHONE_NUM WHERE person_id = ?";
        try {
            List<Map<String, Object>> persons = jdbcTemplate.queryForList(sqlPerson, id);
            if (persons.isEmpty()) return ResponseEntity.status(404).body(Map.of("error", "User not found"));
            Map<String, Object> profile = new java.util.HashMap<>(persons.get(0));
            List<Map<String, Object>> emails = jdbcTemplate.queryForList(sqlEmail, id);
            profile.put("email", emails.isEmpty() ? "" : emails.get(0).get("email_address"));
            List<Map<String, Object>> phones = jdbcTemplate.queryForList(sqlPhone, id);
            profile.put("phone", phones.isEmpty() ? "" : phones.get(0).get("phone_number"));
            return ResponseEntity.ok(profile);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi lấy hồ sơ: " + e.getMessage()));
        }
    }
    @PutMapping("/users/{id}")
    public ResponseEntity<?> updateUserProfile(@PathVariable int id, @RequestBody Map<String, String> data) {
        try {
            jdbcTemplate.update("UPDATE PERSON SET name = ? WHERE person_id = ?", data.get("name"), id);
            if (data.get("email") != null && !data.get("email").isEmpty()) {
                jdbcTemplate.update("DELETE FROM EMAIL WHERE person_id = ?", id);
                Integer maxEmailId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(email_id), 0) + 1 FROM EMAIL", Integer.class);
                jdbcTemplate.update("INSERT INTO EMAIL (email_id, person_id, email_address, email_type) VALUES (?, ?, ?, 'personal')", maxEmailId, id, data.get("email"));
            }
            if (data.get("phone") != null && !data.get("phone").isEmpty()) {
                jdbcTemplate.execute("IF COL_LENGTH('PHONE_NUM', 'phone_number') IS NULL ALTER TABLE PHONE_NUM ADD phone_number VARCHAR(20)");
                jdbcTemplate.update("DELETE FROM PHONE_NUM WHERE person_id = ?", id);
                Integer maxPhoneId = jdbcTemplate.queryForObject("SELECT ISNULL(MAX(phone_id), 0) + 1 FROM PHONE_NUM", Integer.class);
                jdbcTemplate.update("INSERT INTO PHONE_NUM (phone_id, person_id, phone_number, phone_type, country_code) VALUES (?, ?, ?, 'mobile', '+84')", maxPhoneId, id, data.get("phone"));
            }
            return ResponseEntity.ok(Map.of("message", "Cập nhật hồ sơ thành công!"));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi Cập nhật: " + e.getMessage()));
        }
    }
    @GetMapping("/users/{id}/contracts")
    public ResponseEntity<?> getUserContracts(@PathVariable int id) {
        try {
            Map<String, Object> result = new java.util.HashMap<>();
            String sqlBought = "SELECT c.contract_id, c.contract_type, c.start_date, c.end_date, c.price, " +
                               "p.property_id, addr.street_address, addr.ward_district, addr.city_province, p.type AS property_type, " +
                               "a.name AS agent_name, owner.name AS owner_name " +
                               "FROM CONTRACT c " +
                               "JOIN PROPERTY p ON c.property_id = p.property_id " +
                               "JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                               "LEFT JOIN PERSON a ON c.agent_id = a.person_id " +
                               "LEFT JOIN PROP_OWN po ON p.property_id = po.property_id AND po.start_date <= c.start_date AND (po.end_date IS NULL OR po.end_date >= c.start_date) AND po.person_id != c.customer_id " +
                               "LEFT JOIN PERSON owner ON po.person_id = owner.person_id " +
                               "WHERE c.customer_id = ? ORDER BY c.start_date DESC";
            result.put("boughtContracts", jdbcTemplate.queryForList(sqlBought, id));
            String sqlSold = "SELECT c.contract_id, c.contract_type, c.start_date, c.end_date, c.price, " +
                             "p.property_id, addr.street_address, addr.ward_district, addr.city_province, p.type AS property_type, " +
                             "a.name AS agent_name, cust.name AS buyer_name " +
                             "FROM CONTRACT c " +
                             "JOIN PROPERTY p ON c.property_id = p.property_id " +
                             "JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                             "JOIN PROP_OWN po ON p.property_id = po.property_id " +
                             "LEFT JOIN PERSON a ON c.agent_id = a.person_id " +
                             "LEFT JOIN PERSON cust ON c.customer_id = cust.person_id " +
                             "WHERE po.person_id = ? AND po.start_date <= c.start_date AND (po.end_date IS NULL OR po.end_date >= c.start_date) " +
                             "ORDER BY c.start_date DESC";
            result.put("soldContracts", jdbcTemplate.queryForList(sqlSold, id));
            String sqlAgent = "SELECT c.contract_id, c.contract_type, c.start_date, c.end_date, c.price, " +
                              "p.property_id, addr.street_address, addr.ward_district, addr.city_province, p.type AS property_type, " +
                              "cust.name AS buyer_name, owner.name AS owner_name " +
                              "FROM CONTRACT c " +
                              "JOIN PROPERTY p ON c.property_id = p.property_id " +
                              "JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                              "LEFT JOIN PERSON cust ON c.customer_id = cust.person_id " +
                              "LEFT JOIN PROP_OWN po ON p.property_id = po.property_id AND po.start_date <= c.start_date AND (po.end_date IS NULL OR po.end_date >= c.start_date) AND po.person_id != c.customer_id " +
                              "LEFT JOIN PERSON owner ON po.person_id = owner.person_id " +
                              "WHERE c.agent_id = ? ORDER BY c.start_date DESC";
            result.put("agentContracts", jdbcTemplate.queryForList(sqlAgent, id));
            String sqlPayments = "SELECT DISTINCT pm.payment_id, pm.amount, pm.payment_date, pm.payment_method, " +
                                 "c.contract_id, c.contract_type, addr.street_address " +
                                 "FROM PAYMENT pm " +
                                 "JOIN CONTRACT c ON pm.contract_id = c.contract_id " +
                                 "JOIN PROPERTY p ON c.property_id = p.property_id " +
                                 "JOIN ADDRESS addr ON p.address_id = addr.address_id " +
                                 "LEFT JOIN PROP_OWN po ON p.property_id = po.property_id AND po.start_date <= c.start_date AND (po.end_date IS NULL OR po.end_date >= c.start_date) AND po.person_id != c.customer_id " +
                                 "WHERE c.customer_id = ? OR c.agent_id = ? OR po.person_id = ? " +
                                 "ORDER BY pm.payment_date DESC";
            result.put("payments", jdbcTemplate.queryForList(sqlPayments, id, id, id));
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Lỗi tải lịch sử hợp đồng: " + e.getMessage()));
        }
    }
}