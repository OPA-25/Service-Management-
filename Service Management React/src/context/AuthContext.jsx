import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [branding, setBranding] = useState({ companyName: 'Admin Portal', logoUrl: null });
  const [loading, setLoading] = useState(true);

  const loadSession = async () => {
    try {
      const brandRes = await api.get('/admin/branding');
      if (brandRes.data) setBranding(brandRes.data);
    } catch {
      // ignore
    }

    const token = localStorage.getItem('sm_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const meRes = await api.get('/admin/auth/me');
      setUser(meRes.data.user);
      if (meRes.data.branding) setBranding(meRes.data.branding);
    } catch {
      localStorage.removeItem('sm_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSession();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/admin/auth/login', { email, password });
    localStorage.setItem('sm_token', res.data.token);
    setUser(res.data.user);
    if (res.data.branding) setBranding(res.data.branding);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/admin/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('sm_token');
    setUser(null);
  };

  const isAdmin = Boolean(user?.roles?.some((r) => ['Admin', 'Super Admin'].includes(r)));

  const can = (permission) => {
    if (!user) return false;
    if (isAdmin) return true;
    return Array.isArray(user.permissions) && user.permissions.includes(permission);
  };

  const canAny = (...permissions) => {
    if (!user) return false;
    if (isAdmin) return true;
    return permissions.some((p) => can(p));
  };

  const refreshBranding = async () => {
    try {
      const brandRes = await api.get('/admin/branding');
      if (brandRes.data) setBranding(brandRes.data);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, branding, loading, login, logout, can, canAny, isAdmin, refreshBranding }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
