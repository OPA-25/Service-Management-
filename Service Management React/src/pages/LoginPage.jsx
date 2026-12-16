import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, branding } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = `${branding.companyName && branding.companyName !== 'Admin Portal' ? branding.companyName + ' - ' : ''}Portal Login`;
  }, [branding.companyName]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'These credentials do not match our records.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sm-login-bg">
      {/* Top Company Brand Pill on pure white background — zero unwanted tagline */}
      <div
        className="d-inline-flex align-items-center gap-3 px-4 py-2 rounded-4 border mb-4"
        style={{ background: '#ffffff', boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)' }}
      >
        <div
          className="d-flex align-items-center justify-content-center rounded-3"
          style={{
            width: 42,
            height: 42,
            background: branding.logoUrl ? '#ffffff' : 'linear-gradient(135deg, #1a233a, #2563eb)',
            border: branding.logoUrl ? '1px solid #e2e8f0' : 'none',
            padding: 4,
          }}
        >
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.companyName} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
          ) : (
            <i className="fa-solid fa-wrench text-white fs-5" />
          )}
        </div>
        <span className="fw-bold text-dark" style={{ fontSize: 17, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
          {branding.companyName || 'Admin Portal'}
        </span>
      </div>

      {/* Login Card matching Laravel's Portal Access form on crisp white */}
      <div className="sm-login-card">
        <h2 className="fw-bold mb-1 text-dark" style={{ fontSize: 28, fontFamily: 'Rajdhani, Inter, sans-serif' }}>
          Portal Access
        </h2>
        <p className="text-muted small mb-4">Sign in to the service portal</p>

        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label small text-uppercase fw-semibold text-secondary mb-1">
              Email Address
            </label>
            <div className="position-relative">
              <i className="bi bi-envelope position-absolute text-muted" style={{ left: 13, top: '50%', transform: 'translateY(-50%)', fontSize: 14 }} />
              <input
                type="email"
                className="sm-login-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label small text-uppercase fw-semibold text-secondary mb-1">
              Password
            </label>
            <div className="position-relative">
              <i className="bi bi-lock position-absolute text-muted" style={{ left: 13, top: '50%', transform: 'translateY(-50%)', fontSize: 14 }} />
              <input
                type={showPw ? 'text' : 'password'}
                className="sm-login-input pe-5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => setCapsOn(e.getModifierState && e.getModifierState('CapsLock'))}
                onBlur={() => setCapsOn(false)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="btn btn-sm border-0 position-absolute top-50 end-0 translate-middle-y text-secondary me-1"
                onClick={() => setShowPw((s) => !s)}
                aria-label="Show or hide password"
              >
                <i className={`bi ${showPw ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
            {capsOn && <div className="small text-warning mt-1 fw-semibold">Caps Lock is ON</div>}
          </div>

          <div className="d-flex justify-content-between align-items-center small text-muted mb-4">
            <label className="form-check m-0 d-flex align-items-center gap-2" style={{ cursor: 'pointer' }}>
              <input type="checkbox" className="form-check-input m-0" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              <span>Keep me logged in</span>
            </label>
            <span>Authorized Access</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-navy w-100 py-2 fw-bold"
            style={{ fontSize: '15px', letterSpacing: '1.2px', height: 44 }}
          >
            {submitting ? 'VERIFYING...' : 'LOGIN'}
          </button>

          <div className="text-center text-muted mt-3" style={{ fontSize: 11.5 }}>
            Secured session &middot; &copy; {new Date().getFullYear()} {branding.companyName || 'Admin Portal'}
          </div>
        </form>
      </div>
    </div>
  );
}
