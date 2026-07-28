import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Calendar, Clock, DollarSign, RefreshCw, XCircle, Shield,
  TrendingUp, Users, Clipboard, PlusCircle, AlertCircle, Heart, User, CheckCircle2, ChevronLeft, ChevronRight
} from 'lucide-react';

const Dashboard = () => {
  const { user, token, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('bookings'); // bookings, history, admin-stats, admin-bookings, admin-services
  const [myBookings, setMyBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState(null);

  // Reschedule Modal State
  const [reschedulingBooking, setReschedulingBooking] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState([]);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [selectedRescheduleSlot, setSelectedRescheduleSlot] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduleSuccess, setRescheduleSuccess] = useState('');

  // Admin Dashboard State
  const [adminStats, setAdminStats] = useState(null);
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // Admin Create Service Form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Physiotherapy');
  const [newDuration, setNewDuration] = useState('60');
  const [newPrice, setNewPrice] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [serviceSuccess, setServiceSuccess] = useState('');

  // Generate next 7 days for reschedule date picker
  const getNext7Days = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const nextDate = new Date();
      nextDate.setDate(today.getDate() + i);
      dates.push(nextDate);
    }
    return dates;
  };
  const datesList = getNext7Days();
  const formatDateValue = (dateObj) => dateObj.toISOString().split('T')[0];

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchMyBookings();
  }, [user]);

  // Fetch admin stats and all bookings if user is admin
  useEffect(() => {
    if (isAdmin && (activeTab.startsWith('admin-'))) {
      fetchAdminData();
    }
  }, [activeTab, isAdmin]);

  const fetchMyBookings = async () => {
    setLoadingBookings(true);
    setBookingsError(null);
    try {
      const response = await fetch('https://slot-booking-aplication.onrender.com/api/bookings/my-bookings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error('Failed to load your bookings history.');
      }
      const data = await response.json();
      setMyBookings(data);
    } catch (err) {
      console.error(err);
      setBookingsError(err.message);
    } finally {
      setLoadingBookings(false);
    }
  };

  const fetchAdminData = async () => {
    setAdminLoading(true);
    try {
      // Fetch stats
      const statsRes = await fetch('https://slot-booking-aplication.onrender.com/api/admin/dashboard-stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (statsRes.ok) {
        const stats = await statsRes.json();
        setAdminStats(stats);
      }

      // Fetch bookings list
      const bookingsRes = await fetch('https://slot-booking-aplication.onrender.com/api/admin/bookings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (bookingsRes.ok) {
        const list = await bookingsRes.json();
        setAdminBookings(list);
      }
    } catch (err) {
      console.error('Error fetching admin details:', err);
    } finally {
      setAdminLoading(false);
    }
  };

  // Fetch slot availability for reschedule modal
  useEffect(() => {
    const fetchRescheduleSlots = async () => {
      if (!reschedulingBooking || !rescheduleDate) return;
      setRescheduleSlotsLoading(true);
      setRescheduleError('');
      try {
        const response = await fetch(
          `https://slot-booking-aplication.onrender.com/api/slots?serviceId=${reschedulingBooking.serviceId}&date=${rescheduleDate}`
        );
        if (!response.ok) {
          throw new Error('Failed to load slots');
        }
        const data = await response.json();
        setRescheduleSlots(data);
        setSelectedRescheduleSlot('');
      } catch (err) {
        console.error(err);
        setRescheduleError('Unable to fetch slots for this date.');
      } finally {
        setRescheduleSlotsLoading(false);
      }
    };
    fetchRescheduleSlots();
  }, [rescheduleDate, reschedulingBooking]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this wellness session? Releasing the slot allows other patients to schedule.')) {
      return;
    }

    try {
      const response = await fetch(`https://slot-booking-aplication.onrender.com/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Cancellation failed.');
      }

      // Reload
      fetchMyBookings();
      if (isAdmin) fetchAdminData();
    } catch (err) {
      alert(`Error cancelling booking: ${err.message}`);
    }
  };

  const handleRescheduleSubmit = async () => {
    if (!selectedRescheduleSlot) {
      setRescheduleError('Please select a new time slot.');
      return;
    }

    setRescheduleSlotsLoading(true);
    setRescheduleError('');
    try {
      const response = await fetch(`https://slot-booking-aplication.onrender.com/api/bookings/${reschedulingBooking._id}/reschedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          newDate: rescheduleDate,
          newTimeSlot: selectedRescheduleSlot
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Rescheduling failed.');
      }

      setRescheduleSuccess('Session rescheduled successfully!');
      setTimeout(() => {
        setReschedulingBooking(null);
        setRescheduleSuccess('');
        fetchMyBookings();
      }, 1500);
    } catch (err) {
      console.error(err);
      setRescheduleError(err.message);
    } finally {
      setRescheduleSlotsLoading(false);
    }
  };

  // Add new service (Admin)
  const handleAddService = async (e) => {
    e.preventDefault();
    setServiceSuccess('');
    try {
      const response = await fetch('https://slot-booking-aplication.onrender.com/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: newTitle,
          category: newCategory,
          duration: Number(newDuration),
          price: Number(newPrice),
          description: newDescription,
          imageUrl: newImageUrl || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: true
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to add service.');
      }

      setServiceSuccess('New wellness service registered successfully!');
      setNewTitle('');
      setNewPrice('');
      setNewDescription('');
      setNewImageUrl('');

      // Reload admin data
      fetchAdminData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Separate active (upcoming) bookings and cancelled/past history
  const upcomingBookings = myBookings.filter(b => b.status === 'confirmed');
  const pastBookings = myBookings.filter(b => b.status === 'cancelled');

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <h1>Dashboard Portal</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Welcome back, <strong>{user?.name}</strong>. Manage your scheduled slots and appointments.
      </p>

      <div className="dashboard-layout">
        {/* Left Navigation Menu Sidebar */}
        <aside className="dashboard-sidebar" aria-label="Dashboard Sidebar">
          <nav className="sidebar-menu">
            <button
              className={`sidebar-item ${activeTab === 'bookings' ? 'active' : ''}`}
              onClick={() => setActiveTab('bookings')}
            >
              <Calendar size={18} />
              <span>Upcoming Sessions</span>
            </button>
            <button
              className={`sidebar-item ${activeTab === 'history' ? 'active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <XCircle size={18} style={{ color: 'var(--color-accent)' }} />
              <span>Cancelled History</span>
            </button>

            {isAdmin && (
              <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: '12px', paddingLeft: '16px', fontWeight: 800 }}>
                  <Shield size={14} /> Clinic Admin Desk
                </span>
                <button
                  className={`sidebar-item ${activeTab === 'admin-stats' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin-stats')}
                >
                  <TrendingUp size={18} />
                  <span>Clinic Stats</span>
                </button>
                <button
                  className={`sidebar-item ${activeTab === 'admin-bookings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin-bookings')}
                >
                  <Clipboard size={18} />
                  <span>Global Bookings</span>
                </button>
                <button
                  className={`sidebar-item ${activeTab === 'admin-services' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin-services')}
                >
                  <PlusCircle size={18} />
                  <span>Add New Service</span>
                </button>
              </div>
            )}
          </nav>
        </aside>

        {/* Right Tab Content Window */}
        <main className="dashboard-content" role="region" aria-label="Dashboard Panels">

          {/* upcoming sessions view */}
          {activeTab === 'bookings' && (
            <div>
              <h2 style={{ fontSize: '20px', color: 'var(--color-primary)', marginBottom: '24px' }}>
                Scheduled Upcoming Sessions
              </h2>

              {loadingBookings ? (
                <div>Loading your appointments...</div>
              ) : bookingsError ? (
                <div className="lock-countdown">{bookingsError}</div>
              ) : upcomingBookings.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', backgroundColor: 'var(--bg-primary)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <Heart size={40} style={{ color: 'var(--color-accent)', marginBottom: '12px' }} />
                  <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>No Sessions Scheduled</h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>You don't have any upcoming wellness sessions booked.</p>
                  <button onClick={() => navigate('/')} className="btn btn-primary btn-accent" style={{ marginTop: '16px' }}>
                    Browse Services Now
                  </button>
                </div>
              ) : (
                <div>
                  {upcomingBookings.map((b) => (
                    <article key={b._id} className="booking-card">
                      <div className="booking-info">
                        <img
                          className="booking-img"
                          src={b.serviceImage || 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=400'}
                          alt={b.serviceTitle}
                        />
                        <div>
                          <span className="booking-status-tag confirmed" style={{ marginBottom: '6px' }}>
                            Active Hold
                          </span>
                          <h3 style={{ fontSize: '18px', margin: '4px 0' }}>{b.serviceTitle}</h3>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Calendar size={14} /> {new Date(b.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Clock size={14} /> {b.timeSlot}
                            </span>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <DollarSign size={14} /> Fee: ${b.totalAmount} ({b.paymentMethod === 'card' ? 'Paid Online' : 'Pay at Clinic'})
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          onClick={() => {
                            setReschedulingBooking(b);
                            setRescheduleDate(b.date);
                            setSelectedRescheduleSlot('');
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '8px 16px', minHeight: '40px', fontSize: '13px', display: 'flex', gap: '6px' }}
                          aria-label={`Reschedule ${b.serviceTitle}`}
                        >
                          <RefreshCw size={14} />
                          <span>Reschedule</span>
                        </button>
                        <button
                          onClick={() => handleCancelBooking(b._id)}
                          className="btn btn-secondary"
                          style={{ padding: '8px 16px', minHeight: '40px', fontSize: '13px', borderColor: '#b91c1c', color: '#b91c1c' }}
                          aria-label={`Cancel ${b.serviceTitle}`}
                        >
                          <span>Cancel Slot</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* cancelled/past history view */}
          {activeTab === 'history' && (
            <div>
              <h2 style={{ fontSize: '20px', color: 'var(--color-primary)', marginBottom: '24px' }}>
                Cancelled Session Records
              </h2>

              {loadingBookings ? (
                <div>Loading records...</div>
              ) : pastBookings.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No cancelled or past appointments found.
                </div>
              ) : (
                <div>
                  {pastBookings.map((b) => (
                    <article key={b._id} className="booking-card" style={{ opacity: 0.8 }}>
                      <div className="booking-info">
                        <div style={{ padding: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '50%' }}>
                          <Calendar size={32} style={{ color: 'var(--text-muted)' }} />
                        </div>
                        <div>
                          <span className="booking-status-tag cancelled" style={{ marginBottom: '6px' }}>
                            Cancelled
                          </span>
                          <h3 style={{ fontSize: '16px', margin: '4px 0', color: 'var(--text-muted)' }}>{b.serviceTitle}</h3>
                          <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                            <span>Date: {b.date}</span>
                            <span>Time: {b.timeSlot}</span>
                            <span>Charged: ${b.totalAmount}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Admin Stats View */}
          {activeTab === 'admin-stats' && isAdmin && (
            <div>
              <h2 style={{ fontSize: '20px', color: 'var(--color-primary)', marginBottom: '24px' }}>
                Clinic Operation Metrics
              </h2>

              {adminLoading || !adminStats ? (
                <div>Loading operation metrics...</div>
              ) : (
                <div>
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-num">{adminStats.totalBookings}</div>
                      <div className="stat-label">Total Bookings</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-num">{adminStats.activeBookings}</div>
                      <div className="stat-label">Active Bookings</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-num">${adminStats.totalRevenue}</div>
                      <div className="stat-label">Gross Revenue</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-num">{adminStats.totalUsers}</div>
                      <div className="stat-label">Active Patients</div>
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'var(--bg-primary)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', marginTop: '24px' }}>
                    <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>Double Booking Control Lock Engine</h3>
                    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      Our server currently enforces database-level integrity using unique indices. Temporary locks are stored on
                      `BookingSlots` table and cleaned automatically by a background worker every 10 seconds.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Admin All Bookings Lookup */}
          {activeTab === 'admin-bookings' && isAdmin && (
            <div>
              <h2 style={{ fontSize: '20px', color: 'var(--color-primary)', marginBottom: '24px' }}>
                Overall Clinic Scheduling Board
              </h2>

              {adminLoading ? (
                <div>Loading registry...</div>
              ) : adminBookings.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No bookings registered in the clinic database.</div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '12px' }}>Client</th>
                        <th style={{ padding: '12px' }}>Wellness Program</th>
                        <th style={{ padding: '12px' }}>Schedule</th>
                        <th style={{ padding: '12px' }}>Billing</th>
                        <th style={{ padding: '12px' }}>Status</th>
                        <th style={{ padding: '12px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminBookings.map((b) => (
                        <tr key={b._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td style={{ padding: '12px' }}>
                            <strong>{b.userName}</strong>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.userEmail}</div>
                          </td>
                          <td style={{ padding: '12px', fontWeight: 600 }}>{b.serviceTitle}</td>
                          <td style={{ padding: '12px' }}>
                            <div>{b.date}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.timeSlot}</div>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <div>${b.totalAmount}</div>
                            <span style={{ fontSize: '11px', textTransform: 'capitalize', color: b.paymentStatus === 'paid' ? '#2e7559' : 'var(--color-accent)' }}>
                              {b.paymentMethod} ({b.paymentStatus})
                            </span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            <span className={`booking-status-tag ${b.status}`}>
                              {b.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px' }}>
                            {b.status === 'confirmed' && (
                              <button
                                onClick={() => handleCancelBooking(b._id)}
                                className="toolbar-btn"
                                style={{ color: '#b91c1c', fontSize: '12px', border: '1px solid #b91c1c', padding: '4px 8px' }}
                              >
                                Cancel Session
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Admin Services Manager (Register new program) */}
          {activeTab === 'admin-services' && isAdmin && (
            <div>
              <h2 style={{ fontSize: '20px', color: 'var(--color-primary)', marginBottom: '24px' }}>
                Register New Wellness Service
              </h2>

              {serviceSuccess && (
                <div style={{ display: 'flex', gap: '8px', color: '#2e7559', fontSize: '14px', marginBottom: '20px', alignItems: 'center', padding: '12px', backgroundColor: 'rgba(46, 117, 89, 0.1)', borderRadius: '8px' }}>
                  <CheckCircle2 size={20} />
                  <span>{serviceSuccess}</span>
                </div>
              )}

              <form onSubmit={handleAddService} style={{ maxWidth: '600px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-title">Service Title *</label>
                  <input
                    id="new-title"
                    type="text"
                    className="form-input"
                    placeholder="E.g., Senior Yoga Balance & Flow"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="new-category">Category *</label>
                    <select
                      id="new-category"
                      className="form-input"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      style={{ appearance: 'auto' }}
                    >
                      <option value="Physiotherapy">Physiotherapy</option>
                      <option value="Senior Yoga">Senior Yoga</option>
                      <option value="Mobility Assessment">Mobility Assessment</option>
                      <option value="Strength Training">Strength Training</option>
                      <option value="Fall Prevention">Fall Prevention</option>
                      <option value="Home Consultation">Home Consultation</option>
                      <option value="Rehabilitation">Rehabilitation</option>
                      <option value="Wellness Programs">Wellness Programs</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="new-duration">Duration (Minutes) *</label>
                    <input
                      id="new-duration"
                      type="number"
                      className="form-input"
                      value={newDuration}
                      onChange={(e) => setNewDuration(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="new-price">Price ($ USD) *</label>
                    <input
                      id="new-price"
                      type="number"
                      className="form-input"
                      placeholder="50"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="new-image">Image URL (Optional)</label>
                    <input
                      id="new-image"
                      type="text"
                      className="form-input"
                      placeholder="Unsplash / local image path"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="new-desc">Detailed Description *</label>
                  <textarea
                    id="new-desc"
                    className="form-input"
                    rows="4"
                    placeholder="Provide a description of the program and elder-care benefits..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    style={{ resize: 'vertical' }}
                    required
                  ></textarea>
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
                  <span>Register Service</span>
                </button>
              </form>
            </div>
          )}

        </main>
      </div>

      {/* Reschedule Calendar Modal Box */}
      {reschedulingBooking && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-content">
            <div className="modal-header">
              <h2 id="modal-title" style={{ fontSize: '18px', color: 'var(--color-primary)' }}>
                Reschedule Session
              </h2>
              <button
                onClick={() => setReschedulingBooking(null)}
                className="modal-close-btn"
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Select a new date and time slot for <strong>{reschedulingBooking.serviceTitle}</strong>.
              The original slot will only be released once rescheduling is completed.
            </p>

            {rescheduleSuccess && (
              <div style={{ display: 'flex', gap: '8px', color: '#2e7559', fontSize: '14px', marginBottom: '16px', alignItems: 'center', padding: '10px', backgroundColor: 'rgba(46, 117, 89, 0.1)', borderRadius: '8px' }}>
                <CheckCircle2 size={16} />
                <span>{rescheduleSuccess}</span>
              </div>
            )}

            {rescheduleError && (
              <div style={{ display: 'flex', gap: '8px', color: '#b91c1c', fontSize: '13px', marginBottom: '16px', alignItems: 'center', padding: '10px', backgroundColor: '#fef2f2', borderRadius: '8px' }}>
                <AlertCircle size={16} />
                <span>{rescheduleError}</span>
              </div>
            )}

            {/* Date Select Nav */}
            <div className="form-group">
              <label className="form-label" htmlFor="resched-date-picker">1. Select New Date</label>
              <div className="date-picker-nav">
                <button
                  type="button"
                  className="toolbar-btn"
                  onClick={() => {
                    const idx = datesList.findIndex(d => formatDateValue(d) === rescheduleDate);
                    if (idx > 0) setRescheduleDate(formatDateValue(datesList[idx - 1]));
                  }}
                  disabled={rescheduleDate === formatDateValue(datesList[0])}
                  style={{ minHeight: '36px', padding: '0 8px' }}
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="date-display" style={{ fontSize: '14px' }}>
                  {new Date(rescheduleDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </span>
                <button
                  type="button"
                  className="toolbar-btn"
                  onClick={() => {
                    const idx = datesList.findIndex(d => formatDateValue(d) === rescheduleDate);
                    if (idx < datesList.length - 1) setRescheduleDate(formatDateValue(datesList[idx + 1]));
                  }}
                  disabled={rescheduleDate === formatDateValue(datesList[datesList.length - 1])}
                  style={{ minHeight: '36px', padding: '0 8px' }}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Time Slot Select */}
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="form-label">2. Select Time Slot</label>

              {rescheduleSlotsLoading ? (
                <div style={{ textAlign: 'center', padding: '16px', fontSize: '13px' }}>Loading times...</div>
              ) : (
                <div className="slots-grid" style={{ maxHeight: '180px' }}>
                  {rescheduleSlots.map((slot) => {
                    const now = new Date();
                    const isLocked = slot.status === 'locked' && new Date(slot.lockedUntil) > now;
                    const isBooked = slot.status === 'booked';
                    const isLockedByMe = isLocked && slot.lockedBy === user.id;

                    let isDisabled = false;
                    let displayStatus = 'Available';

                    if (isBooked) {
                      isDisabled = true;
                      displayStatus = 'Booked';
                    } else if (isLocked && !isLockedByMe) {
                      isDisabled = true;
                      displayStatus = 'Holding';
                    }

                    // Check if this matches rescheduled target
                    const isSelected = selectedRescheduleSlot === slot.timeSlot;

                    return (
                      <div
                        key={slot.timeSlot}
                        className={`slot-item ${isDisabled ? 'disabled' : ''} ${isSelected ? 'selected' : ''}`}
                        onClick={() => !isDisabled && setSelectedRescheduleSlot(slot.timeSlot)}
                        style={{ padding: '8px 12px', minHeight: '36px', fontSize: '13px' }}
                      >
                        <span>{slot.timeSlot}</span>
                        <span style={{ fontSize: '11px', opacity: 0.8 }}>{displayStatus}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                onClick={() => setReschedulingBooking(null)}
                className="btn btn-secondary"
                style={{ padding: '8px 16px', minHeight: '40px', fontSize: '13px' }}
                disabled={rescheduleSlotsLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRescheduleSubmit}
                className="btn btn-primary"
                style={{ padding: '8px 16px', minHeight: '40px', fontSize: '13px' }}
                disabled={!selectedRescheduleSlot || rescheduleSlotsLoading}
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
