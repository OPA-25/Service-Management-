import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, branding } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sm-login-bg">
      <div className="sm-login-grid">
        <div>
          <div
            className="d-inline-flex align-items-center gap-3 px-3 py-2 rounded-4 mb-4"
            style={{ background: 'rgba(255,255,255,0.92)', color: '#0f172a' }}
          >
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.companyName} style={{ height: 38 }} />
            ) : (
              <div
                className="d-grid place-items-center rounded-3 text-white"
                style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#2563eb,#102d58)', display: 'grid', placeItems: 'center' }}
              >
                <i className="fa-solid fa-truck-fast fs-5" />
              </div>
            )}
            <div className="fw-bold" style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 18, letterSpacing: 1 }}>
              {branding.companyName}
            </div>
          </div>
          <h1 className="display-5 fw-bold mb-3" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
            Fleet &amp; Workshop Service Management Portal
          </h1>
          <p className="text-secondary fs-6 mb-4" style={{ maxWidth: 520, color: '#94a3b8' }}>
            Unified workshop operations for Preventive Maintenance scheduling, Job Cards, Machine Work Orders,
            Procurement &amp; GRN, Inventory Ledger, and Financial Analytics.
          </p>
          <div className="d-flex flex-wrap gap-3">
            {[
              { icon: 'fa-solid fa-wrench', label: 'Job Cards & Timers' },
              { icon: 'fa-solid fa-calendar-check', label: 'PM Scheduling' },
              { icon: 'fa-solid fa-boxes-stacked', label: 'Live Inventory' },
              { icon: 'fa-solid fa-chart-line', label: 'P&L Analytics' },
            ].map((item) => (
              <div
                key={item.label}
                className="px-3 py-2 rounded-3 d-flex align-items-center gap-2"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', fontSize: 13 }}
              >
                <i className={`${item.icon} text-info`} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sm-login-card">
          <h2 className="fw-bold mb-1" style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 30 }}>
            Admin Portal Sign In
          </h2>
          <p className="small mb-4" style={{ color: '#8196b4' }}>
            Enter your credentials to access the Service Management workspace.
          </p>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small text-uppercase fw-semibold" style={{ color: '#94a3b8' }}>
                Email Address
              </label>
              <input
                type="email"
                className="sm-login-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gmail.com"
                required
              />
            </div>

            <div className="mb-4">
              <label className="form-label small text-uppercase fw-semibold" style={{ color: '#94a3b8' }}>
                Password
              </label>
              <div className="position-relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="sm-login-input pe-5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                />
                <button
                  type="button"
                  className="btn btn-sm border-0 position-absolute top-50 end-0 translate-middle-y text-secondary me-1"
                  onClick={() => setShowPw((s) => !s)}
                >
                  <i className={`bi ${showPw ? 'bi-eye-slash' : 'bi-eye'}`} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary w-100 py-2 fw-bold"
              style={{
                background: 'linear-gradient(90deg,#1a233a,#2563eb)',
                border: 0,
                fontFamily: 'Rajdhani, sans-serif',
                fontSize: 18,
                letterSpacing: 1.5,
              }}
            >
              {submitting ? 'SIGNING IN...' : 'SIGN IN'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
