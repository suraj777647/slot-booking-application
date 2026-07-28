import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import ServiceDetail from './pages/ServiceDetail';
import Login from './pages/Login';
import Checkout from './pages/Checkout';
import Confirmation from './pages/Confirmation';
import Dashboard from './pages/Dashboard';
import { ShieldAlert } from 'lucide-react';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '100px 0', fontWeight: 'bold' }}>Verifying security profile...</div>;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function AppContent() {
  return (
    <Router>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        {/* Navigation Bar */}
        <Navbar />

        {/* Core Layout Window */}
        <main style={{ flex: '1 0 auto' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/service/:id" element={<ServiceDetail />} />
            <Route path="/login" element={<Login />} />
            <Route 
              path="/checkout" 
              element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/confirmation" 
              element={
                <ProtectedRoute>
                  <Confirmation />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            {/* Fallback to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Global Footer */}
        <footer style={{ 
          backgroundColor: 'var(--color-primary)', 
          color: 'rgba(255,255,255,0.85)', 
          padding: '48px 0', 
          marginTop: '60px',
          borderTop: '2px solid var(--color-accent)'
        }}>
          <div className="container" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: '32px', fontSize: '14px' }}>
            <div>
              <div className="logo" style={{ color: 'white', marginBottom: '16px' }}>
                <div className="logo-icon" style={{ backgroundColor: 'white', color: 'var(--color-primary)' }}>K</div>
                <span>KineticAge</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '13px', lineHeight: '1.6', maxWidth: '320px' }}>
                KineticAge is dedicated to promoting wellness, flexibility, and independent living for seniors 
                through modern orthopedic therapy and supportive coaching.
              </p>
            </div>
            <div>
              <h3 style={{ color: 'white', fontSize: '16px', marginBottom: '16px' }}>Operating Hours</h3>
              <ul style={{ listStyle: 'none', padding: 0, color: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li>Monday – Friday: 8:00 AM – 6:00 PM</li>
                <li>Saturday: 9:00 AM – 4:00 PM</li>
                <li>Sunday: Closed (Emergency consult only)</li>
              </ul>
            </div>
            <div>
              <h3 style={{ color: 'white', fontSize: '16px', marginBottom: '16px' }}>Contact Desk</h3>
              <ul style={{ listStyle: 'none', padding: 0, color: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li>Phone: 1-800-KINETIC (546-3842)</li>
                <li>Email: wellness@kineticage.com</li>
                <li>HQ: 750 Wellness Way, Suite 100, Austin, TX</li>
              </ul>
            </div>
          </div>
          <div style={{ textAlign: 'center', marginTop: '40px', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
            © {new Date().getFullYear()} KineticAge Wellness Inc. All rights reserved.
          </div>
        </footer>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AccessibilityProvider>
        <AppContent />
      </AccessibilityProvider>
    </AuthProvider>
  );
}

export default App;
