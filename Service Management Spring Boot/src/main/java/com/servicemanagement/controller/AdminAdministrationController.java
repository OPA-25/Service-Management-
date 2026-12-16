package com.servicemanagement.controller;

import com.servicemanagement.common.ApiException;
import com.servicemanagement.common.AuditLogService;
import com.servicemanagement.common.ExportService;
import com.servicemanagement.common.FileStorageService;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
public class AdminAdministrationController {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final FileStorageService fileStorageService;
    private final ExportService exportService;

    public AdminAdministrationController(JdbcTemplate jdbc, PermissionService permissionService, PasswordEncoder passwordEncoder, AuditLogService auditLogService, FileStorageService fileStorageService, ExportService exportService) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.fileStorageService = fileStorageService;
        this.exportService = exportService;
    }

    // ===================== USERS =====================

    @GetMapping("/users")
    public Map<String, Object> listUsers(@RequestParam(required = false) String search) {
        permissionService.require("User-index");
        StringBuilder sql = new StringBuilder(
                "SELECT id, name, email, status, user_type, fleet_owner_id, created_at FROM users WHERE (user_type <> 'external_user' OR user_type IS NULL)"
        );
        List<Object> params = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (name LIKE ? OR email LIKE ?)");
            params.add("%" + search.trim() + "%");
            params.add("%" + search.trim() + "%");
        }
        sql.append(" ORDER BY name ASC");
        List<Map<String, Object>> users = jdbc.queryForList(sql.toString(), params.toArray());
        for (Map<String, Object> u : users) {
            Long uid = ((Number) u.get("id")).longValue();
            List<String> roles = jdbc.queryForList(
                    "SELECT r.name FROM roles r JOIN model_has_roles mhr ON mhr.role_id = r.id WHERE mhr.model_id = ?",
                    String.class, uid
            );
            u.put("roles", roles);
        }
        long activeCount = users.stream().filter(u -> "active".equalsIgnoreCase(Objects.toString(u.get("status"), ""))).count();
        long inactiveCount = users.size() - activeCount;
        long rolesCount = count("SELECT COUNT(*) FROM roles");
        return Map.of(
                "data", users,
                "stats", Map.of(
                        "total", users.size(),
                        "active", activeCount,
                        "inactive", inactiveCount,
                        "rolesCount", rolesCount
                )
        );
    }

    @GetMapping("/users/{id}")
    public Map<String, Object> getUser(@PathVariable Long id) {
        permissionService.requireAny("User-index", "User-edit");
        Map<String, Object> u = jdbc.queryForList(
                "SELECT id, name, email, status, user_type, fleet_owner_id, created_at, updated_at FROM users WHERE id = ?",
                id
        ).stream().findFirst().orElseThrow(() -> ApiException.notFound("User not found."));
        List<String> roles = jdbc.queryForList(
                "SELECT r.name FROM roles r JOIN model_has_roles mhr ON mhr.role_id = r.id WHERE mhr.model_id = ?",
                String.class, id
        );
        u.put("roles", roles);
        return u;
    }

    @PostMapping("/users")
    @Transactional
    public Map<String, Object> createUser(@RequestBody Map<String, Object> body) {
        permissionService.require("User-create");
        String name = str(body.get("name"));
        String email = str(body.get("email"));
        String password = str(body.get("password"));
        String userType = str(body.getOrDefault("user_type", "internal_user"));
        @SuppressWarnings("unchecked")
        List<String> roleNames = body.get("roles") instanceof List<?> l
                ? l.stream().map(String::valueOf).toList() : List.of();

        if (name.isEmpty()) throw ApiException.unprocessable("name", "Name is required.");
        if (email.isEmpty()) throw ApiException.unprocessable("email", "Email is required.");
        if (password.length() < 8) throw ApiException.unprocessable("password", "Password must be at least 8 characters.");
        if (roleNames.isEmpty()) throw ApiException.unprocessable("roles", "At least one role is required.");

        Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE email = ?", Integer.class, email);
        if (exists != null && exists > 0) throw ApiException.unprocessable("email", "Email already exists.");

        String encoded = passwordEncoder.encode(password);
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO users (name, email, password, status, user_type, created_at, updated_at) VALUES (?, ?, ?, 'active', ?, NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, name);
            ps.setString(2, email);
            ps.setString(3, encoded);
            ps.setString(4, userType);
            return ps;
        }, kh);
        Long userId = kh.getKey().longValue();

        syncUserRoles(userId, roleNames);
        auditLogService.log("App\\Models\\User", userId, "created", "Created user " + email, null, Map.of("name", name, "email", email, "roles", roleNames));
        return getUser(userId);
    }

    @PutMapping("/users/{id}")
    @Transactional
    public Map<String, Object> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("User-edit");
        Map<String, Object> existing = getUser(id);
        String name = str(body.get("name"));
        String email = str(body.get("email"));
        String password = str(body.get("password"));
        String userType = str(body.getOrDefault("user_type", existing.get("user_type")));
        @SuppressWarnings("unchecked")
        List<String> roleNames = body.get("roles") instanceof List<?> l
                ? l.stream().map(String::valueOf).toList() : List.of();

        if (name.isEmpty()) throw ApiException.unprocessable("name", "Name is required.");
        if (email.isEmpty()) throw ApiException.unprocessable("email", "Email is required.");

        Integer dup = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE email = ? AND id <> ?", Integer.class, email, id);
        if (dup != null && dup > 0) throw ApiException.unprocessable("email", "Email already exists.");

        if (!password.isEmpty()) {
            if (password.length() < 8) throw ApiException.unprocessable("password", "Password must be at least 8 characters.");
            jdbc.update("UPDATE users SET name = ?, email = ?, password = ?, user_type = ?, updated_at = NOW() WHERE id = ?",
                    name, email, passwordEncoder.encode(password), userType, id);
        } else {
            jdbc.update("UPDATE users SET name = ?, email = ?, user_type = ?, updated_at = NOW() WHERE id = ?",
                    name, email, userType, id);
        }
        if (!roleNames.isEmpty()) {
            syncUserRoles(id, roleNames);
        }
        auditLogService.log("App\\Models\\User", id, "updated", "Updated user " + email, existing, body);
        return getUser(id);
    }

    @PostMapping("/users/{id}/activate")
    public Map<String, Object> activateUser(@PathVariable Long id) {
        permissionService.requireAny("User-activate", "User-action");
        jdbc.update("UPDATE users SET status = 'active', updated_at = NOW() WHERE id = ?", id);
        auditLogService.log("App\\Models\\User", id, "activated", "Activated user #" + id, null, Map.of("status", "active"));
        return Map.of("message", "User activated successfully.");
    }

    @PostMapping("/users/{id}/inactivate")
    public Map<String, Object> inactivateUser(@PathVariable Long id) {
        permissionService.requireAny("User-inactivate", "User-action");
        jdbc.update("UPDATE users SET status = 'inactive', updated_at = NOW() WHERE id = ?", id);
        auditLogService.log("App\\Models\\User", id, "inactivated", "Inactivated user #" + id, null, Map.of("status", "inactive"));
        return Map.of("message", "User inactivated successfully.");
    }

    private void syncUserRoles(Long userId, List<String> roleNames) {
        jdbc.update("DELETE FROM model_has_roles WHERE model_id = ?", userId);
        for (String rn : roleNames) {
            List<Long> rids = jdbc.queryForList("SELECT id FROM roles WHERE name = ? AND status = 'active'", Long.class, rn);
            if (!rids.isEmpty()) {
                jdbc.update("INSERT INTO model_has_roles (role_id, model_type, model_id) VALUES (?, 'App\\\\Models\\\\User', ?)",
                        rids.get(0), userId);
            }
        }
    }

    // ===================== ROLES & PERMISSIONS =====================

    @GetMapping("/permissions")
    public Map<String, Object> listPermissions() {
        permissionService.requireAny("Role-index", "Role-create", "Role-edit");
        List<Map<String, Object>> all = jdbc.queryForList("SELECT id, name, guard_name FROM permissions ORDER BY name ASC");
        Map<String, List<Map<String, Object>>> grouped = new LinkedHashMap<>();
        for (Map<String, Object> p : all) {
            String name = String.valueOf(p.get("name"));
            String prefix = name.contains("-") ? name.substring(0, name.indexOf('-')) : "General";
            if (name.equals("Setting-company")) prefix = "Company Settings";
            grouped.computeIfAbsent(prefix, k -> new ArrayList<>()).add(p);
        }
        return Map.of("permissions", all, "grouped", grouped);
    }

    @GetMapping("/roles")
    public Map<String, Object> listRoles() {
        permissionService.require("Role-index");
        List<Map<String, Object>> roles = jdbc.queryForList("SELECT id, name, guard_name, status, created_at FROM roles ORDER BY id ASC");
        for (Map<String, Object> r : roles) {
            Long rid = ((Number) r.get("id")).longValue();
            List<String> perms = jdbc.queryForList(
                    "SELECT p.name FROM permissions p JOIN role_has_permissions rhp ON rhp.permission_id = p.id WHERE rhp.role_id = ?",
                    String.class, rid
            );
            r.put("permissions", perms);
            r.put("permissions_count", perms.size());
        }
        return Map.of("data", roles);
    }

    @GetMapping("/roles/{id}")
    public Map<String, Object> getRole(@PathVariable Long id) {
        permissionService.requireAny("Role-index", "Role-View", "Role-edit");
        Map<String, Object> r = jdbc.queryForList("SELECT id, name, guard_name, status, created_at FROM roles WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Role not found."));
        List<String> perms = jdbc.queryForList(
                "SELECT p.name FROM permissions p JOIN role_has_permissions rhp ON rhp.permission_id = p.id WHERE rhp.role_id = ?",
                String.class, id
        );
        r.put("permissions", perms);
        return r;
    }

    @PostMapping("/roles")
    @Transactional
    public Map<String, Object> createRole(@RequestBody Map<String, Object> body) {
        permissionService.require("Role-create");
        String name = str(body.get("name"));
        if (name.isEmpty()) throw ApiException.unprocessable("name", "Role name is required.");
        Integer dup = jdbc.queryForObject("SELECT COUNT(*) FROM roles WHERE name = ?", Integer.class, name);
        if (dup != null && dup > 0) throw ApiException.unprocessable("name", "Role name already exists.");

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO roles (name, guard_name, status, created_at, updated_at) VALUES (?, 'web', 'active', NOW(), NOW())",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setString(1, name);
            return ps;
        }, kh);
        Long roleId = kh.getKey().longValue();
        List<String> perms = body.get("permissions") instanceof List<?> l ? l.stream().map(String::valueOf).toList() : List.of();
        syncRolePermissions(roleId, perms);
        auditLogService.log("App\\Models\\Role", roleId, "created", "Created role " + name, null, Map.of("name", name, "permissions", perms));
        return getRole(roleId);
    }

    @PutMapping("/roles/{id}")
    @Transactional
    public Map<String, Object> updateRole(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        permissionService.require("Role-edit");
        Map<String, Object> existing = getRole(id);
        String name = str(body.get("name"));
        if (name.isEmpty()) throw ApiException.unprocessable("name", "Role name is required.");
        Integer dup = jdbc.queryForObject("SELECT COUNT(*) FROM roles WHERE name = ? AND id <> ?", Integer.class, name, id);
        if (dup != null && dup > 0) throw ApiException.unprocessable("name", "Role name already exists.");

        jdbc.update("UPDATE roles SET name = ?, updated_at = NOW() WHERE id = ?", name, id);
        if (body.get("permissions") instanceof List<?> l) {
            List<String> perms = l.stream().map(String::valueOf).toList();
            syncRolePermissions(id, perms);
        }
        auditLogService.log("App\\Models\\Role", id, "updated", "Updated role " + name, existing, body);
        return getRole(id);
    }

    @PostMapping("/roles/{id}/activate")
    public Map<String, Object> activateRole(@PathVariable Long id) {
        permissionService.requireAny("Role-activate", "Role-action");
        jdbc.update("UPDATE roles SET status = 'active', updated_at = NOW() WHERE id = ?", id);
        return Map.of("message", "Role activated successfully.");
    }

    @PostMapping("/roles/{id}/inactivate")
    public Map<String, Object> inactivateRole(@PathVariable Long id) {
        permissionService.requireAny("Role-inactivate", "Role-action");
        Map<String, Object> role = getRole(id);
        if ("Admin".equalsIgnoreCase(String.valueOf(role.get("name")))) {
            throw ApiException.badRequest("Primary Admin role cannot be inactivated.");
        }
        jdbc.update("UPDATE roles SET status = 'inactive', updated_at = NOW() WHERE id = ?", id);
        return Map.of("message", "Role inactivated successfully.");
    }

    private void syncRolePermissions(Long roleId, List<String> permNames) {
        jdbc.update("DELETE FROM role_has_permissions WHERE role_id = ?", roleId);
        for (String pn : permNames) {
            List<Long> pids = jdbc.queryForList("SELECT id FROM permissions WHERE name = ?", Long.class, pn);
            if (!pids.isEmpty()) {
                jdbc.update("INSERT INTO role_has_permissions (permission_id, role_id) VALUES (?, ?)", pids.get(0), roleId);
            }
        }
    }

    // ===================== COMPANY SETTINGS =====================

    @GetMapping("/company-settings")
    public Map<String, Object> getCompanySettings() {
        permissionService.require("Setting-company");
        Map<String, Object> setting = jdbc.queryForList("SELECT * FROM company_settings ORDER BY id ASC LIMIT 1")
                .stream().findFirst().orElse(new LinkedHashMap<>());
        List<String> states = jdbc.queryForList("SELECT DISTINCT state FROM city_state WHERE state IS NOT NULL AND state <> '' ORDER BY state ASC", String.class);
        return Map.of("data", setting, "states", states);
    }

    @PostMapping("/company-settings")
    public Map<String, Object> updateCompanySettings(
            @RequestParam Map<String, String> params,
            @RequestParam(name = "logo", required = false) MultipartFile logoFile) {
        permissionService.require("Setting-company");

        String name = str(params.get("name"));
        if (name.isEmpty()) throw ApiException.unprocessable("name", "Company name is required.");

        BigDecimal mechPct = dec(params.get("mechanic_share_pct"), new BigDecimal("45"));
        BigDecimal leadPct = dec(params.get("lead_share_pct"), new BigDecimal("30"));
        BigDecimal helpPct = dec(params.get("helper_share_pct"), new BigDecimal("15"));
        if (leadPct.add(helpPct).compareTo(mechPct) != 0) {
            throw ApiException.unprocessable("helper_share_pct", "Lead and helper percentages must add up to the solo mechanic percentage.");
        }

        List<Map<String, Object>> existingRows = jdbc.queryForList("SELECT id, logo_path FROM company_settings ORDER BY id ASC LIMIT 1");
        String logoPath = existingRows.isEmpty() ? null : Objects.toString(existingRows.get(0).get("logo_path"), null);
        if ("true".equalsIgnoreCase(params.get("remove_logo")) || "1".equals(params.get("remove_logo"))) {
            fileStorageService.deleteIfExists(logoPath);
            logoPath = null;
        }
        if (logoFile != null && !logoFile.isEmpty()) {
            fileStorageService.deleteIfExists(logoPath);
            logoPath = fileStorageService.store(logoFile, "company_logo");
        }

        if (existingRows.isEmpty()) {
            jdbc.update(
                    "INSERT INTO company_settings (name, email, phone_number, mobile_number, country, state, city, pincode, address, address_2, state_2, city_2, delivery_address, gst_no, pan, tan, cin_no, ac_number, bank_name, ifsc_code, branch, term_condition, threshold_value, shortage_value, mechanic_share_pct, lead_share_pct, helper_share_pct, logo_path, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, 'India', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    name, params.get("email"), params.get("phone_number"), params.get("mobile_number"),
                    params.get("state"), params.get("city"), params.get("pincode"), params.get("address"),
                    params.get("address_2"), params.get("state_2"), params.get("city_2"), params.get("delivery_address"),
                    params.get("gst_no"), params.get("pan"), params.get("tan"), params.get("cin_no"),
                    params.get("ac_number"), params.get("bank_name"), params.get("ifsc_code"), params.get("branch"),
                    params.get("term_condition"), params.get("threshold_value"), params.get("shortage_value"),
                    mechPct, leadPct, helpPct, logoPath
            );
        } else {
            Long id = ((Number) existingRows.get(0).get("id")).longValue();
            jdbc.update(
                    "UPDATE company_settings SET name=?, email=?, phone_number=?, mobile_number=?, country='India', state=?, city=?, pincode=?, address=?, address_2=?, state_2=?, city_2=?, delivery_address=?, gst_no=?, pan=?, tan=?, cin_no=?, ac_number=?, bank_name=?, ifsc_code=?, branch=?, term_condition=?, threshold_value=?, shortage_value=?, mechanic_share_pct=?, lead_share_pct=?, helper_share_pct=?, logo_path=?, updated_at=NOW() WHERE id=?",
                    name, params.get("email"), params.get("phone_number"), params.get("mobile_number"),
                    params.get("state"), params.get("city"), params.get("pincode"), params.get("address"),
                    params.get("address_2"), params.get("state_2"), params.get("city_2"), params.get("delivery_address"),
                    params.get("gst_no"), params.get("pan"), params.get("tan"), params.get("cin_no"),
                    params.get("ac_number"), params.get("bank_name"), params.get("ifsc_code"), params.get("branch"),
                    params.get("term_condition"), params.get("threshold_value"), params.get("shortage_value"),
                    mechPct, leadPct, helpPct, logoPath, id
            );
        }
        auditLogService.log("App\\Models\\CompanySetting", 1L, "updated", "Updated company settings", null, Map.of("name", name));
        return getCompanySettings();
    }

    // ===================== AUDIT LOGS =====================

    @GetMapping("/audit-logs")
    public Map<String, Object> listAuditLogs(
            @RequestParam(required = false) String event,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "200") int limit) {
        permissionService.require("AuditLog-index");
        StringBuilder sql = new StringBuilder("SELECT * FROM audit_logs WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (event != null && !event.isBlank()) {
            sql.append(" AND event = ?");
            params.add(event);
        }
        if (module != null && !module.isBlank()) {
            sql.append(" AND auditable_type LIKE ?");
            params.add("%" + module + "%");
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (summary LIKE ? OR user_name LIKE ? OR auditable_type LIKE ?)");
            String like = "%" + search.trim() + "%";
            params.add(like);
            params.add(like);
            params.add(like);
        }
        sql.append(" ORDER BY id DESC LIMIT ?");
        params.add(Math.min(limit, 1000));
        return Map.of("data", jdbc.queryForList(sql.toString(), params.toArray()));
    }

    @GetMapping("/audit-logs/{id}")
    public Map<String, Object> getAuditLog(@PathVariable Long id) {
        permissionService.require("AuditLog-index");
        return jdbc.queryForList("SELECT * FROM audit_logs WHERE id = ?", id)
                .stream().findFirst().orElseThrow(() -> ApiException.notFound("Audit log not found."));
    }

    @GetMapping("/audit-logs/export")
    public ResponseEntity<byte[]> exportAuditLogs() {
        permissionService.require("AuditLog-index");
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT id, event, auditable_type, auditable_id, user_name, user_role, summary, ip_address, created_at FROM audit_logs ORDER BY id DESC LIMIT 2000");
        return exportService.toExcelFromMaps(
                "audit-logs.xlsx",
                "Audit Logs",
                List.of("ID", "Event", "Module", "Record ID", "User", "Role", "Summary", "IP Address", "Timestamp"),
                List.of("id", "event", "auditable_type", "auditable_id", "user_name", "user_role", "summary", "ip_address", "created_at"),
                rows
        );
    }

    private long count(String sql) {
        Long val = jdbc.queryForObject(sql, Long.class);
        return val != null ? val : 0L;
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private BigDecimal dec(String s, BigDecimal def) {
        if (s == null || s.isBlank()) return def;
        try { return new BigDecimal(s.trim()); } catch (Exception e) { return def; }
    }
}
