import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, Phone, UserCheck, ShieldAlert, AlertCircle } from 'lucide-react';

const Login = () => {
  const { login, register, error, setError, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  // Read where the user was heading before auth (e.g., checkout page with slot details)
  const from = location.state?.from || '/';
  const serviceId = location.state?.serviceId;
  const date = location.state?.date;
  const timeSlot = location.state?.timeSlot;

  // Clear previous errors on mount
  useEffect(() => {
    setError(null);
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      if (serviceId && date && timeSlot) {
        navigate('/checkout', { state: { serviceId, date, timeSlot } });
      } else {
        navigate(from);
      }
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || (!isLogin && !name)) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(name, email, password, phone);
      }
      // Successful login will trigger redirection via useEffect
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Quick Demo Login function
  const handleQuickLogin = async (demoEmail, demoPassword) => {
    setLoading(true);
    setError(null);
    try {
      await login(demoEmail, demoPassword);
    } catch (err) {
      setError('Demo login failed. Please ensure the backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <div className="auth-container" role="main" aria-label={isLogin ? 'Login form' : 'Register form'}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '28px', color: 'var(--color-primary)' }}>
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {isLogin 
              ? 'Sign in to schedule your senior wellness sessions.' 
              : 'Sign up to manage and confirm your mobility slots.'}
          </p>
        </div>

        {error && (
          <div style={{ display: 'flex', gap: '8px', color: '#b91c1c', fontSize: '14px', marginBottom: '20px', alignItems: 'center', padding: '12px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fca5a5' }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">Full Name *</label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--text-muted)' }} />
                <input
                  id="register-name"
                  type="text"
                  className="form-input"
                  style={{ paddingLeft: '48px' }}
                  placeholder="Arthur Pendelton"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">Email Address *</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--text-muted)' }} />
              <input
                id="auth-email"
                type="email"
                className="form-input"
                style={{ paddingLeft: '48px' }}
                placeholder="senior@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="register-phone">Phone Number (Optional)</label>
              <div style={{ position: 'relative' }}>
                <Phone size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--text-muted)' }} />
                <input
                  id="register-phone"
                  type="tel"
                  className="form-input"
                  style={{ paddingLeft: '48px' }}
                  placeholder="555-0199"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">Password *</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--text-muted)' }} />
              <input
                id="auth-password"
                type="password"
                className="form-input"
                style={{ paddingLeft: '48px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '10px' }}
            disabled={loading}
          >
            {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="auth-toggle">
          {isLogin ? (
            <p>
              New to KineticAge?{' '}
              <button 
                type="button"
                className="toolbar-btn" 
                style={{ display: 'inline', color: 'var(--color-accent)', fontWeight: 700 }}
                onClick={() => { setIsLogin(false); setError(null); }}
              >
                Create an account
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{' '}
              <button 
                type="button"
                className="toolbar-btn" 
                style={{ display: 'inline', color: 'var(--color-primary)', fontWeight: 700 }}
                onClick={() => { setIsLogin(true); setError(null); }}
              >
                Sign in here
              </button>
            </p>
          )}
        </div>

        {/* Quick Demo Credentials Panel */}
        <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid var(--border-color)' }}>
          <h2 style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
            <UserCheck size={16} /> Quick Demo Logins
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={() => handleQuickLogin('senior@gmail.com', 'senior123')}
              className="btn btn-secondary"
              style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', minHeight: '44px', width: '100%' }}
              disabled={loading}
              type="button"
            >
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Senior Client (Arthur)</span>
              <span style={{ fontSize: '11px', opacity: 0.7 }}>senior123</span>
            </button>
            <button
              onClick={() => handleQuickLogin('admin@kineticage.com', 'admin123')}
              className="btn btn-secondary"
              style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', minHeight: '44px', width: '100%' }}
              disabled={loading}
              type="button"
            >
              <span style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ShieldAlert size={14} style={{ color: 'var(--color-accent)' }} /> Admin Staff (Clinic)
              </span>
              <span style={{ fontSize: '11px', opacity: 0.7 }}>admin123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
