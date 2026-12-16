package com.servicemanagement.security;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class PermissionService {

    private final JdbcTemplate jdbc;

    public PermissionService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public AdminUserDetails loadAdminUserById(Long userId) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, name, email, password, status, user_type, fleet_owner_id FROM users WHERE id = ?",
                userId
        );
        if (rows.isEmpty()) {
            return null;
        }
        return buildUserDetails(rows.get(0));
    }

    public AdminUserDetails loadAdminUserByEmail(String email) {
        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, name, email, password, status, user_type, fleet_owner_id FROM users WHERE email = ?",
                email
        );
        if (rows.isEmpty()) {
            return null;
        }
        return buildUserDetails(rows.get(0));
    }

    private AdminUserDetails buildUserDetails(Map<String, Object> u) {
        Long userId = ((Number) u.get("id")).longValue();
        List<String> roleList = jdbc.queryForList(
                "SELECT r.name FROM roles r " +
                        "JOIN model_has_roles mhr ON mhr.role_id = r.id " +
                        "WHERE mhr.model_id = ? AND r.status = 'active'",
                String.class, userId
        );
        Set<String> roles = new HashSet<>(roleList);

        List<String> rolePerms = jdbc.queryForList(
                "SELECT DISTINCT p.name FROM permissions p " +
                        "JOIN role_has_permissions rhp ON rhp.permission_id = p.id " +
                        "JOIN model_has_roles mhr ON mhr.role_id = rhp.role_id " +
                        "WHERE mhr.model_id = ?",
                String.class, userId
        );
        List<String> directPerms = jdbc.queryForList(
                "SELECT DISTINCT p.name FROM permissions p " +
                        "JOIN model_has_permissions mhp ON mhp.permission_id = p.id " +
                        "WHERE mhp.model_id = ?",
                String.class, userId
        );
        Set<String> permissions = new HashSet<>(rolePerms);
        permissions.addAll(directPerms);

        if (roles.contains("Admin")) {
            List<String> allPerms = jdbc.queryForList("SELECT name FROM permissions", String.class);
            permissions.addAll(allPerms);
        }

        Number foId = (Number) u.get("fleet_owner_id");
        return new AdminUserDetails(
                userId,
                (String) u.get("name"),
                (String) u.get("email"),
                (String) u.get("password"),
                (String) u.get("status"),
                (String) u.get("user_type"),
                foId != null ? foId.longValue() : null,
                roles,
                permissions
        );
    }

    public AdminUserDetails currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AdminUserDetails details) {
            return details;
        }
        return null;
    }

    public boolean can(String permission) {
        AdminUserDetails user = currentUser();
        return user != null && user.hasPermission(permission);
    }

    public boolean canAny(String... permissions) {
        AdminUserDetails user = currentUser();
        if (user == null) return false;
        if (user.isAdmin()) return true;
        for (String p : permissions) {
            if (user.hasPermission(p)) return true;
        }
        return false;
    }

    public void require(String permission) {
        if (!can(permission)) {
            throw new com.servicemanagement.common.ApiException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Unauthorized action. Missing permission: " + permission
            );
        }
    }

    public void requireAny(String... permissions) {
        if (!canAny(permissions)) {
            throw new com.servicemanagement.common.ApiException(
                    org.springframework.http.HttpStatus.FORBIDDEN,
                    "Unauthorized action."
            );
        }
    }
}
