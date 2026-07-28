import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { Eye, LogOut, User, Calendar, Settings, Accessibility, Shield } from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const { contrastMode, textScale, toggleContrast, changeTextScale } = useAccessibility();
  const navigate = useNavigate();
  const location = useLocation();
  const [showDemoMenu, setShowDemoMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar" aria-label="Main Navigation">
      <div className="container navbar-container">
        <Link to="/" className="logo" aria-label="KineticAge Home">
          <div className="logo-icon" aria-hidden="true">K</div>
          <span>KineticAge</span>
        </Link>

        <div className="nav-links">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>
          
          {user ? (
            <>
              <Link to="/dashboard" className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={18} />
                  <span>My Bookings</span>
                </div>
              </Link>
              {isAdmin && (
                <span className="booking-status-tag confirmed" style={{ fontSize: '12px', fontWeight: 'bold' }}>
                  Admin Panel
                </span>
              )}
            </>
          ) : (
            <Link to="/login" className={`nav-link ${location.pathname === '/login' ? 'active' : ''}`}>
              Book Now
            </Link>
          )}

          {/* Accessibility Toolbar */}
          <div className="accessibility-toolbar" aria-label="Accessibility Controls">
            <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Accessibility size={16} /> Text:
            </span>
            <button 
              className={`toolbar-btn ${textScale === 'normal' ? 'active' : ''}`}
              onClick={() => changeTextScale('normal')}
              title="Reset text size"
              aria-label="Normal text size"
            >
              A
            </button>
            <button 
              className={`toolbar-btn ${textScale === 'large' ? 'active' : ''}`}
              onClick={() => changeTextScale('large')}
              title="Make text larger"
              aria-label="Large text size"
            >
              A+
            </button>
            <button 
              className={`toolbar-btn ${textScale === 'xlarge' ? 'active' : ''}`}
              onClick={() => changeTextScale('xlarge')}
              title="Make text extra large"
              aria-label="Extra large text size"
            >
              A++
            </button>

            <span style={{ borderLeft: '1px solid var(--border-color)', height: '16px', margin: '0 4px' }}></span>

            <button 
              className={`toolbar-btn ${contrastMode ? 'active' : ''}`}
              onClick={toggleContrast}
              title="Toggle contrast style for visibility"
              aria-label="Toggle high contrast mode"
            >
              <Eye size={16} />
              <span>Contrast</span>
            </button>
          </div>

          {/* User Section */}
          <div className="user-profile-section" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ fontSize: '14px', fontWeight: 600 }}>
                  Hi, {user.name.split(' ')[0]}
                </span>
                <button 
                  onClick={handleLogout} 
                  className="btn btn-secondary" 
                  style={{ padding: '8px 16px', minHeight: '36px', fontSize: '14px' }}
                  aria-label="Logout"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link 
                  to="/login" 
                  className="btn btn-primary" 
                  style={{ padding: '8px 16px', minHeight: '36px', fontSize: '14px' }}
                >
                  Sign In
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
