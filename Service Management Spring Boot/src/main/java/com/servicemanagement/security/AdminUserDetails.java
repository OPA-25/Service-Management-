package com.servicemanagement.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.HashSet;
import java.util.Set;

public class AdminUserDetails implements UserDetails {
    private final Long id;
    private final String name;
    private final String email;
    private final String password;
    private final String status;
    private final String userType;
    private final Long fleetOwnerId;
    private final Set<String> roles;
    private final Set<String> permissions;
    private final Collection<? extends GrantedAuthority> authorities;

    public AdminUserDetails(Long id, String name, String email, String password,
                            String status, String userType, Long fleetOwnerId,
                            Set<String> roles, Set<String> permissions) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
        this.status = status;
        this.userType = userType;
        this.fleetOwnerId = fleetOwnerId;
        this.roles = roles;
        this.permissions = permissions;

        Set<GrantedAuthority> auths = new HashSet<>();
        for (String role : roles) {
            auths.add(new SimpleGrantedAuthority("ROLE_" + role));
        }
        for (String perm : permissions) {
            auths.add(new SimpleGrantedAuthority(perm));
        }
        this.authorities = auths;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    @Override
    public String getPassword() { return password; }
    public String getStatus() { return status; }
    public String getUserType() { return userType; }
    public Long getFleetOwnerId() { return fleetOwnerId; }
    public Set<String> getRoles() { return roles; }
    public Set<String> getPermissions() { return permissions; }
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }

    public boolean isAdmin() {
        return roles.contains("Admin");
    }

    public boolean hasPermission(String permission) {
        return isAdmin() || permissions.contains(permission);
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return "active".equalsIgnoreCase(status);
    }
}
