package com.servicemanagement.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.servicemanagement.security.AdminUserDetails;
import com.servicemanagement.security.PermissionService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class AuditLogService {

    private final JdbcTemplate jdbc;
    private final PermissionService permissionService;
    private final ObjectMapper objectMapper;

    public AuditLogService(JdbcTemplate jdbc, PermissionService permissionService, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.permissionService = permissionService;
        this.objectMapper = objectMapper;
    }

    public void log(String modelType, Long modelId, String event, String summary, Object oldValues, Object newValues) {
        try {
            AdminUserDetails user = permissionService.currentUser();
            Long userId = user != null ? user.getId() : null;
            String userName = user != null ? user.getName() : "System";
            String userRole = (user != null && !user.getRoles().isEmpty())
                    ? String.join(", ", user.getRoles())
                    : "System";

            String ip = null;
            String ua = null;
            String url = null;
            if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attrs) {
                HttpServletRequest req = attrs.getRequest();
                ip = req.getRemoteAddr();
                ua = req.getHeader("User-Agent");
                url = req.getRequestURI();
            }

            String oldJson = oldValues != null ? objectMapper.writeValueAsString(oldValues) : null;
            String newJson = newValues != null ? objectMapper.writeValueAsString(newValues) : null;

            jdbc.update(
                    "INSERT INTO audit_logs (auditable_type, auditable_id, event, user_id, user_name, user_role, summary, old_values, new_values, ip_address, user_agent, url, created_at, updated_at) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())",
                    modelType, modelId, event, userId, userName, userRole, summary, oldJson, newJson, ip, ua, url
            );
        } catch (Exception ignored) {
        }
    }
}
