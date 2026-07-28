import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Calendar, Clock, DollarSign, ChevronLeft, ChevronRight, AlertCircle, Sparkles } from 'lucide-react';

const ServiceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Date selection state (Defaults to today)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingError, setBookingError] = useState(null);

  // Generate list of next 7 days for the date selector menu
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

  // Format date headers (e.g. "Mon, Jul 28")
  const formatDateHeader = (dateObj) => {
    return dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatDateValue = (dateObj) => {
    return dateObj.toISOString().split('T')[0];
  };

  // Fetch Service Details
  useEffect(() => {
    const fetchService = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/services/${id}`);
        if (!response.ok) {
          throw new Error('Service not found or failed to fetch details');
        }
        const data = await response.json();
        setService(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchService();
  }, [id]);

  // Fetch Time Slots whenever date changes
  useEffect(() => {
    const fetchSlots = async () => {
      setSlotsLoading(true);
      setBookingError(null);
      try {
        const response = await fetch(`http://localhost:5000/api/slots?serviceId=${id}&date=${selectedDate}`);
        if (!response.ok) {
          throw new Error('Failed to load slots');
        }
        const data = await response.json();
        setSlots(data);
        // Reset selected slot on date change
        setSelectedSlot(null);
      } catch (err) {
        console.error(err);
        setBookingError('Unable to load available slots for this date.');
      } finally {
        setSlotsLoading(false);
      }
    };
    if (service) {
      fetchSlots();
    }
  }, [id, selectedDate, service]);

  const handleSlotClick = (slot) => {
    if (slot.status === 'booked') return;
    
    // Check if slot is temporarily locked by another user (not expired)
    if (slot.status === 'locked') {
      const now = new Date();
      const expires = new Date(slot.lockedUntil);
      // If lock has not expired and was not locked by current user
      if (expires > now && slot.lockedBy !== (user ? user.id : null)) {
        return; // Slot is locked
      }
    }

    setSelectedSlot(slot.timeSlot);
    setBookingError(null);
  };

  const handleProceedToCheckout = async () => {
    if (!selectedSlot) {
      setBookingError('Please select a time slot to proceed.');
      return;
    }

    // Redirect to login if user is not authenticated
    if (!user) {
      navigate('/login', { state: { from: `/checkout`, serviceId: id, date: selectedDate, timeSlot: selectedSlot } });
      return;
    }

    // Direct to checkout with slot selection state
    navigate('/checkout', {
      state: {
        serviceId: id,
        serviceTitle: service.title,
        price: service.price,
        duration: service.duration,
        date: selectedDate,
        timeSlot: selectedSlot
      }
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px', fontWeight: 'bold' }}>Loading service details...</div>;
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '60px 0', textAlign: 'center' }}>
        <h2>Error Loading Page</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/')} className="btn btn-primary" style={{ marginTop: '20px' }}>
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <button 
        onClick={() => navigate('/')} 
        className="btn btn-secondary" 
        style={{ padding: '8px 16px', minHeight: '36px', fontSize: '14px', marginBottom: '24px' }}
        aria-label="Back to Services"
      >
        <ChevronLeft size={16} />
        <span>Back to Services</span>
      </button>

      <div className="detail-layout">
        {/* Service details Column */}
        <div>
          <img className="service-detail-img" src={service.imageUrl} alt={service.title} />
          
          <div className="detail-info-card">
            <span className="booking-status-tag confirmed" style={{ marginBottom: '12px' }}>
              {service.category}
            </span>
            <h1 className="detail-title">{service.title}</h1>
            
            <div className="detail-meta-grid">
              <div className="detail-meta-box">
                <div className="detail-meta-label">Duration</div>
                <div className="detail-meta-val" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <Clock size={16} />
                  <span>{service.duration} Mins</span>
                </div>
              </div>
              <div className="detail-meta-box">
                <div className="detail-meta-label">Category</div>
                <div className="detail-meta-val">{service.category}</div>
              </div>
              <div className="detail-meta-box">
                <div className="detail-meta-label">Session Price</div>
                <div className="detail-meta-val">${service.price}</div>
              </div>
            </div>

            <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>
              Description & Health Benefits
            </h3>
            <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{service.description}</p>

            <div style={{ marginTop: '24px', padding: '16px', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius)', display: 'flex', gap: '12px', alignItems: 'center' }}>
              <Sparkles style={{ color: 'var(--color-accent)' }} size={24} />
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                <strong>KineticAge Promise:</strong> All wellness sessions are led by certified therapists, customized for your flexibility and energy level, and fully insured.
              </div>
            </div>
          </div>
        </div>

        {/* Calendar / Slots Scheduler Column */}
        <div>
          <div className="scheduler-card" role="region" aria-label="Select date and time slot">
            <h2 style={{ fontSize: '20px', marginBottom: '16px', color: 'var(--color-primary)' }}>
              1. Choose Date & Time
            </h2>
            
            {/* Date Picker Grid */}
            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="form-label" htmlFor="date-nav">Select Date</label>
              <div className="date-picker-nav" id="date-nav">
                <button 
                  className="toolbar-btn"
                  onClick={() => {
                    const idx = datesList.findIndex(d => formatDateValue(d) === selectedDate);
                    if (idx > 0) setSelectedDate(formatDateValue(datesList[idx - 1]));
                  }}
                  disabled={selectedDate === formatDateValue(datesList[0])}
                  style={{ minHeight: '36px', padding: '0 8px' }}
                  aria-label="Previous day"
                >
                  <ChevronLeft size={20} />
                </button>
                
                <span className="date-display">
                  {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </span>
                
                <button 
                  className="toolbar-btn"
                  onClick={() => {
                    const idx = datesList.findIndex(d => formatDateValue(d) === selectedDate);
                    if (idx < datesList.length - 1) setSelectedDate(formatDateValue(datesList[idx + 1]));
                  }}
                  disabled={selectedDate === formatDateValue(datesList[datesList.length - 1])}
                  style={{ minHeight: '36px', padding: '0 8px' }}
                  aria-label="Next day"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Horizontal Dates Quick Bar */}
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginTop: '10px' }}>
                {datesList.map((d) => {
                  const val = formatDateValue(d);
                  const isSelected = val === selectedDate;
                  return (
                    <button
                      key={val}
                      className={`toolbar-btn ${isSelected ? 'active' : ''}`}
                      style={{ 
                        flexShrink: 0, 
                        flexDirection: 'column', 
                        padding: '10px 14px', 
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        minHeight: '60px'
                      }}
                      onClick={() => setSelectedDate(val)}
                      aria-label={formatDateHeader(d)}
                    >
                      <span style={{ fontSize: '11px', textTransform: 'uppercase', opacity: 0.8 }}>
                        {d.toLocaleDateString('en-US', { weekday: 'short' })}
                      </span>
                      <span style={{ fontSize: '18px', fontWeight: 800 }}>
                        {d.getDate()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slots Grid */}
            <div className="form-group">
              <label className="form-label">Available Time Slots</label>
              
              {slotsLoading ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                  Loading sessions...
                </div>
              ) : slots.length === 0 ? (
                <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No sessions available on this date.
                </div>
              ) : (
                <div className="slots-grid">
                  {slots.map((slot) => {
                    const now = new Date();
                    const isLocked = slot.status === 'locked' && new Date(slot.lockedUntil) > now;
                    const isBooked = slot.status === 'booked';
                    const isLockedByMe = isLocked && slot.lockedBy === (user ? user.id : null);
                    
                    let displayStatus = 'Available';
                    let isDisabled = false;
                    let displayClass = '';

                    if (isBooked) {
                      displayStatus = 'Fully Booked';
                      isDisabled = true;
                      displayClass = 'disabled';
                    } else if (isLocked) {
                      if (isLockedByMe) {
                        displayStatus = 'Your Hold (Active)';
                        displayClass = '';
                      } else {
                        displayStatus = 'Holding (Checkout)';
                        isDisabled = true;
                        displayClass = 'disabled';
                      }
                    }

                    const isCurrentlySelected = selectedSlot === slot.timeSlot;

                    return (
                      <div
                        key={slot.timeSlot}
                        className={`slot-item ${displayClass} ${isCurrentlySelected ? 'selected' : ''}`}
                        onClick={() => !isDisabled && handleSlotClick(slot)}
                        role="button"
                        aria-disabled={isDisabled}
                        aria-pressed={isCurrentlySelected}
                      >
                        <span>{slot.timeSlot}</span>
                        <span className={`slot-status-badge ${
                          isBooked ? 'booked' : isLocked ? 'locked' : 'available'
                        }`}>
                          {displayStatus}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {bookingError && (
              <div style={{ display: 'flex', gap: '8px', color: '#b91c1c', fontSize: '14px', margin: '16px 0', alignItems: 'center', padding: '10px', backgroundColor: '#fef2f2', borderRadius: '8px' }}>
                <AlertCircle size={18} />
                <span>{bookingError}</span>
              </div>
            )}

            <button 
              onClick={handleProceedToCheckout} 
              className={`btn btn-primary btn-accent`}
              style={{ width: '100%', marginTop: '12px' }}
              disabled={!selectedSlot || slotsLoading}
            >
              <span>{user ? 'Proceed to Checkout' : 'Sign in to Book'}</span>
            </button>
            
            <p style={{ fontSize: '11px', textAlign: 'center', color: 'var(--text-muted)', marginTop: '12px' }}>
              Selecting a slot holds it for 10 minutes while you complete your checkout details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetail;
