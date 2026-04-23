package com.example.demo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*", methods = {RequestMethod.POST, RequestMethod.OPTIONS})
public class AuthController {
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> creds) {
        String sql = "SELECT person_id, account_role FROM ACCOUNT WHERE username = ? AND password_hash = ?";
        List<Map<String, Object>> users = jdbcTemplate.queryForList(sql, creds.get("username"), creds.get("password"));
        if (users.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Sai tài khoản hoặc mật khẩu!"));
        }
        return ResponseEntity.ok(Map.of("message", "Thành công", "person_id", users.get(0).get("person_id"), "account_role", users.get(0).get("account_role")));
    }
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> data) {
        try {
            KeyHolder keyHolder = new GeneratedKeyHolder();
            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement("INSERT INTO PERSON (name) VALUES (?)", Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, data.get("fullname"));
                return ps;
            }, keyHolder);
            Number key = keyHolder.getKey();
            if (key == null) {
                throw new Exception("Không lấy được ID từ Database");
            }
            Integer newId = key.intValue();
            jdbcTemplate.update("INSERT INTO CUSTOMER (person_id) VALUES (?)", newId);
            jdbcTemplate.update("INSERT INTO ACCOUNT (username, password_hash, person_id, account_role) VALUES (?, ?, ?, 'customer')",
                data.get("username"), data.get("password"), newId);
            return ResponseEntity.ok(Map.of("message", "Đăng ký thành công!"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(Map.of("error", "Tên đăng nhập đã tồn tại hoặc lỗi CSDL."));
        }
    }
}