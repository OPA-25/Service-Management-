package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.JwtService;
import com.servicemanagement.security.PermissionService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminAuthController {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final PermissionService permissionService;

    public AdminAuthController(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, JwtService jwtService, PermissionService permissionService) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.permissionService = permissionService;
    }

    @GetMapping("/branding")
    public Map<String, Object> branding() {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, name, email, logo_path FROM company_settings ORDER BY id ASC LIMIT 1");
        String name = "Admin Portal";
        String logoPath = null;
        if (!rows.isEmpty()) {
            Object n = rows.get(0).get("name");
            if (n != null && !String.valueOf(n).isBlank()) {
                name = String.valueOf(n);
            }
            Object lp = rows.get(0).get("logo_path");
            if (lp != null && !String.valueOf(lp).isBlank()) {
                String clean = String.valueOf(lp).replaceFirst("^/+", "");
                logoPath = (clean.startsWith("uploads/") || clean.startsWith("storage/")) ? "/" + clean : "/uploads/" + clean;
            }
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("companyName", name);
        res.put("logoUrl", logoPath);
        return res;
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@RequestBody Map<String, Object> body) {
        String email = body.get("email") != null ? String.valueOf(body.get("email")).trim() : "";
        String password = body.get("password") != null ? String.valueOf(body.get("password")) : "";

        if (email.isEmpty() || password.isEmpty()) {
            throw ApiException.unprocessable("email", "Email and password are required.");
        }

        AdminUserDetails user = permissionService.loadAdminUserByEmail(email);
        if (user == null || !passwordEncoder.matches(password, user.getPassword())) {
            throw ApiException.unprocessable("email", "These credentials do not match our records.");
        }
        if (!user.isEnabled()) {
            throw ApiException.forbidden("Your account is inactive.");
        }
        if (user.getRoles().isEmpty()) {
            throw ApiException.forbidden("You do not have permission to access the admin portal.");
        }

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("token", token);
        res.put("user", Map.of(
                "id", user.getId(),
                "name", user.getName(),
                "email", user.getEmail(),
                "user_type", user.getUserType() != null ? user.getUserType() : "internal_user",
                "status", user.getStatus(),
                "roles", user.getRoles(),
                "permissions", user.getPermissions()
        ));
        res.put("branding", branding());
        return res;
    }

    @GetMapping("/auth/me")
    public Map<String, Object> me() {
        AdminUserDetails user = permissionService.currentUser();
        if (user == null) {
            throw ApiException.forbidden("Unauthenticated.");
        }
        return Map.of(
                "user", Map.of(
                        "id", user.getId(),
                        "name", user.getName(),
                        "email", user.getEmail(),
                        "user_type", user.getUserType() != null ? user.getUserType() : "internal_user",
                        "status", user.getStatus(),
                        "roles", user.getRoles(),
                        "permissions", user.getPermissions()
                ),
                "branding", branding()
        );
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout() {
        return Map.of("message", "Logged out successfully.");
    }

    @GetMapping("/states")
    public List<String> states() {
        return jdbc.queryForList(
                "SELECT DISTINCT state FROM city_state WHERE state IS NOT NULL AND state <> '' ORDER BY state ASC",
                String.class
        );
    }

    @GetMapping("/cities")
    public List<Map<String, Object>> cities(@RequestParam(name = "state", required = false) String state) {
        if (state == null || state.isBlank()) {
            return List.of();
        }
        return jdbc.queryForList(
                "SELECT DISTINCT city FROM city_state WHERE state = ? AND city IS NOT NULL AND city <> '' ORDER BY city ASC",
                state.trim()
        );
    }
}
