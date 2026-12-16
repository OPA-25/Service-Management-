package com.servicemanagement.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;

@Component
public class ApiTokenAuthFilter extends OncePerRequestFilter {

    private final JdbcTemplate jdbc;

    public ApiTokenAuthFilter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        boolean isMechanicApi = path.startsWith("/api/mechanic/")
                && !path.equals("/api/mechanic/login")
                && !path.equals("/api/mechanic/login/verify");
        boolean isNormalApi = path.equals("/api/logout")
                || path.equals("/api/profile")
                || path.equals("/api/vehicles");
        return !(isMechanicApi || isNormalApi);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            sendJsonError(response, 401, "Unauthenticated.");
            return;
        }

        String plainToken = authHeader.substring(7).trim();
        String hashed = sha256(plainToken);
        String path = request.getRequestURI();

        List<Map<String, Object>> tokens = jdbc.queryForList(
                "SELECT id, user_id, user_type FROM api_access_tokens WHERE token = ? LIMIT 1",
                hashed
        );
        if (tokens.isEmpty()) {
            sendJsonError(response, 401, "Unauthenticated.");
            return;
        }

        Map<String, Object> tok = tokens.get(0);
        Long tokenId = ((Number) tok.get("id")).longValue();
        Long userId = ((Number) tok.get("user_id")).longValue();
        String userType = String.valueOf(tok.get("user_type"));

        if (path.startsWith("/api/mechanic/")) {
            if (!userType.contains("MechanicMaster")) {
                sendJsonError(response, 401, "Unauthenticated.");
                return;
            }
            List<Map<String, Object>> mechs = jdbc.queryForList(
                    "SELECT id, mechanic_id, name, mobile, designation, primary_skill, status FROM mechanic_masters WHERE id = ? LIMIT 1",
                    userId
            );
            if (mechs.isEmpty()) {
                sendJsonError(response, 401, "Mechanic account not found.");
                return;
            }
            Map<String, Object> mech = mechs.get(0);
            if (!"active".equalsIgnoreCase(String.valueOf(mech.get("status")))) {
                sendJsonError(response, 403, "Your mechanic account is inactive.");
                return;
            }
            jdbc.update("UPDATE api_access_tokens SET last_used_at = NOW() WHERE id = ?", tokenId);
            request.setAttribute("mechanic", mech);
            request.setAttribute("mechanicId", userId);
            request.setAttribute("apiTokenId", tokenId);
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    mech, null, List.of(new SimpleGrantedAuthority("ROLE_MECHANIC"))
            );
            SecurityContextHolder.getContext().setAuthentication(auth);
        } else {
            List<Map<String, Object>> users = jdbc.queryForList(
                    "SELECT id, name, email, status, user_type, fleet_owner_id FROM users WHERE id = ? LIMIT 1",
                    userId
            );
            if (users.isEmpty()) {
                sendJsonError(response, 401, "Unauthenticated.");
                return;
            }
            Map<String, Object> u = users.get(0);
            jdbc.update("UPDATE api_access_tokens SET last_used_at = NOW() WHERE id = ?", tokenId);
            request.setAttribute("apiUser", u);
            request.setAttribute("apiTokenId", tokenId);
            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                    u, null, List.of(new SimpleGrantedAuthority("ROLE_API_USER"))
            );
            SecurityContextHolder.getContext().setAuthentication(auth);
        }

        filterChain.doFilter(request, response);
    }

    public static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void sendJsonError(HttpServletResponse response, int status, String msg) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.getWriter().write("{\"message\":\"" + msg + "\"}");
    }
}
