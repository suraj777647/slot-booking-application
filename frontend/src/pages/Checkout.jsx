import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Clock, CreditCard, ShieldCheck, Clipboard, AlertCircle, Calendar, ArrowLeft, Landmark } from 'lucide-react';

const Checkout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  // Retrieve routing states
  const bookingState = location.state;

  const [lockedUntil, setLockedUntil] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(null);

  // Form selections
  const [paymentMethod, setPaymentMethod] = useState('card'); // card, insurance, counter

  // Card Form
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  // Insurance Form
  const [insuranceProvider, setInsuranceProvider] = useState('');
  const [policyNumber, setPolicyNumber] = useState('');

  // If page was loaded without any slot booking state, redirect home
  useEffect(() => {
    if (!bookingState || !bookingState.serviceId || !bookingState.date || !bookingState.timeSlot) {
      navigate('/');
    } else {
      // Step 1: Request backend to lock the slot
      activateSlotLock();
    }

    // Clean up: Release lock if user navigates away before completing
    return () => {
      if (bookingState && bookingState.serviceId && !confirming) {
        releaseSlotLock();
      }
    };
  }, []);

  // Request temporary slot hold
  const activateSlotLock = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('https://slot-booking-aplication.onrender.com/api/slots/lock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId: bookingState.serviceId,
          date: bookingState.date,
          timeSlot: bookingState.timeSlot
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to hold slot. It might be locked by another user.');
      }

      setLockedUntil(data.lockedUntil);

      // Calculate initial timer value
      const targetTime = new Date(data.lockedUntil).getTime();
      const initialDiff = Math.max(0, Math.floor((targetTime - Date.now()) / 1000));
      setTimeLeft(initialDiff);
    } catch (err) {
      console.error('Activate lock error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Release the lock if they back out
  const releaseSlotLock = async () => {
    try {
      await fetch('https://slot-booking-aplication.onrender.com/api/slots/release', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId: bookingState.serviceId,
          date: bookingState.date,
          timeSlot: bookingState.timeSlot
        })
      });
    } catch (err) {
      console.error('Release lock error:', err);
    }
  };

  // Live Timer Effect
  useEffect(() => {
    if (!lockedUntil || timeLeft === null) return;

    const interval = setInterval(() => {
      const targetTime = new Date(lockedUntil).getTime();
      const diff = Math.floor((targetTime - Date.now()) / 1000);

      if (diff <= 0) {
        clearInterval(interval);
        setTimeLeft(0);
        setError('Your 10-minute hold has expired. Please go back to the service page and select the slot again.');
      } else {
        setTimeLeft(diff);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockedUntil, timeLeft]);

  // Format seconds to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Submit and confirm booking
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (confirming) return;

    if (timeLeft === 0) {
      setError('Your slot hold has expired. Please choose another slot.');
      return;
    }

    // Validation
    if (paymentMethod === 'card') {
      if (!cardName || !cardNumber || !cardExpiry || !cardCvv) {
        setError('Please complete all credit card fields.');
        return;
      }
    } else if (paymentMethod === 'insurance') {
      if (!insuranceProvider || !policyNumber) {
        setError('Please enter your insurance provider and policy number.');
        return;
      }
    }

    setConfirming(true);
    setError(null);

    try {
      const response = await fetch('https://slot-booking-aplication.onrender.com/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId: bookingState.serviceId,
          date: bookingState.date,
          timeSlot: bookingState.timeSlot,
          paymentMethod,
          totalAmount: bookingState.price
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Booking confirmation failed.');
      }

      // Successful checkout! Route to confirmation screen
      navigate('/confirmation', {
        state: {
          booking: data.booking,
          serviceTitle: bookingState.serviceTitle,
          price: bookingState.price,
          date: bookingState.date,
          timeSlot: bookingState.timeSlot,
          paymentMethod
        }
      });
    } catch (err) {
      console.error('Confirm booking error:', err);
      setError(err.message);
      setConfirming(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <h2>Securing your session slot...</h2>
        <p>This will temporarily lock the slot to prevent double-bookings.</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <Link
        to={`/service/${bookingState?.serviceId}`}
        className="btn btn-secondary"
        style={{ padding: '8px 16px', minHeight: '36px', fontSize: '14px', marginBottom: '24px' }}
      >
        <ArrowLeft size={16} />
        <span>Back to Calendar</span>
      </Link>

      <h1 style={{ marginBottom: '8px' }}>Complete Your Booking</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
        Please check your wellness program details and select a billing method below.
      </p>

      {/* Countdown Warning */}
      {timeLeft !== null && timeLeft > 0 && !error && (
        <div className="lock-countdown" role="timer" aria-live="polite">
          <Clock size={20} />
          <span>Slot held for you. Please complete booking within: <strong>{formatTime(timeLeft)}</strong></span>
        </div>
      )}

      {error && (
        <div style={{ display: 'flex', gap: '8px', color: '#b91c1c', fontSize: '15px', marginBottom: '24px', alignItems: 'center', padding: '16px', backgroundColor: '#fef2f2', borderRadius: '12px', border: '1px solid #fca5a5' }}>
          <AlertCircle size={22} style={{ flexShrink: 0 }} />
          <div>
            <strong>Booking Notice: </strong> {error}
            {timeLeft === 0 && (
              <button
                onClick={() => navigate(`/service/${bookingState.serviceId}`)}
                className="btn btn-primary"
                style={{ display: 'block', marginTop: '12px', padding: '8px 16px', minHeight: '36px', fontSize: '13px' }}
              >
                Go back to select new slot
              </button>
            )}
          </div>
        </div>
      )}

      <div className="checkout-layout">
        {/* Form Details Column */}
        <div className="checkout-steps">
          {/* Step 1: User Account Verification (Done since logged in) */}
          <div className="checkout-card">
            <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={20} style={{ color: '#2e7559' }} /> Customer Profile Secured
            </h2>
            <div style={{ padding: '12px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', fontSize: '14px' }}>
              <div><strong>Name:</strong> {user?.name}</div>
              <div><strong>Email:</strong> {user?.email}</div>
              {user?.phone && <div><strong>Phone:</strong> {user.phone}</div>}
            </div>
          </div>

          {/* Step 2: Payment Selection */}
          <div className="checkout-card">
            <h2 style={{ fontSize: '18px', color: 'var(--color-primary)', marginBottom: '20px' }}>
              2. Select Payment Method
            </h2>

            <div className="payment-options-grid" role="radiogroup" aria-label="Billing method">
              <button
                type="button"
                className={`payment-card ${paymentMethod === 'card' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('card')}
                role="radio"
                aria-checked={paymentMethod === 'card'}
              >
                <CreditCard className="payment-card-icon" />
                <span className="payment-card-title">Credit / Debit Card</span>
              </button>

              <button
                type="button"
                className={`payment-card ${paymentMethod === 'insurance' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('insurance')}
                role="radio"
                aria-checked={paymentMethod === 'insurance'}
              >
                <Landmark className="payment-card-icon" />
                <span className="payment-card-title">Health Insurance Claim</span>
              </button>

              <button
                type="button"
                className={`payment-card ${paymentMethod === 'counter' ? 'selected' : ''}`}
                onClick={() => setPaymentMethod('counter')}
                role="radio"
                aria-checked={paymentMethod === 'counter'}
              >
                <Clipboard className="payment-card-icon" />
                <span className="payment-card-title">Pay at Clinic Counter</span>
              </button>
            </div>

            {/* Dynamic Billing Sub-Forms */}
            {paymentMethod === 'card' && (
              <div style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: '12px', backgroundColor: 'var(--bg-primary)' }}>
                <h3 style={{ fontSize: '15px', marginBottom: '16px' }}>Cardholder Information</h3>

                <div className="form-group">
                  <label className="form-label" htmlFor="card-name">Cardholder Name *</label>
                  <input
                    id="card-name"
                    type="text"
                    className="form-input text-normal"
                    placeholder="Arthur Pendelton"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="card-number">Card Number *</label>
                  <input
                    id="card-number"
                    type="text"
                    className="form-input"
                    placeholder="4111 2222 3333 4444"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="card-expiry">Expiry Date *</label>
                    <input
                      id="card-expiry"
                      type="text"
                      className="form-input"
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="card-cvv">CVV *</label>
                    <input
                      id="card-cvv"
                      type="text"
                      className="form-input"
                      placeholder="123"
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'insurance' && (
              <div style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: '12px', backgroundColor: 'var(--bg-primary)' }}>
                <h3 style={{ fontSize: '15px', marginBottom: '12px' }}>Insurance Cover Details</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                  KineticAge accepts Medicare, Medicaid, and major health insurances. We will process your booking claim and mail the report.
                </p>

                <div className="form-group">
                  <label className="form-label" htmlFor="insurance-provider">Insurance Provider Name *</label>
                  <input
                    id="insurance-provider"
                    type="text"
                    className="form-input"
                    placeholder="Medicare / BlueShield"
                    value={insuranceProvider}
                    onChange={(e) => setInsuranceProvider(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="policy-number">Policy / Member ID Number *</label>
                  <input
                    id="policy-number"
                    type="text"
                    className="form-input"
                    placeholder="POL-12345678"
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'counter' && (
              <div style={{ padding: '20px', border: '1px solid var(--border-color)', borderRadius: '12px', backgroundColor: 'var(--bg-primary)', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <Clipboard size={32} style={{ color: 'var(--color-primary)' }} />
                <div style={{ fontSize: '14px' }}>
                  <strong>Pay at the Clinic Counter:</strong> No online payment is requested right now.
                  You can pay with Cash, Check, or Card upon arrival at the wellness desk.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Column */}
        <div>
          <div className="summary-card" role="region" aria-label="Order Summary">
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
              Booking Summary
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--color-primary)' }}>
                {bookingState.serviceTitle}
              </div>

              <div className="summary-item" style={{ borderBottom: 'none', padding: 0 }}>
                <span className="receipt-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Calendar size={16} /> Date:</span>
                <span style={{ fontWeight: 600 }}>{new Date(bookingState.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>

              <div className="summary-item" style={{ borderBottom: 'none', padding: 0 }}>
                <span className="receipt-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Clock size={16} /> Time Slot:</span>
                <span style={{ fontWeight: 600 }}>{bookingState.timeSlot}</span>
              </div>

              <div className="summary-item" style={{ borderBottom: 'none', padding: 0 }}>
                <span className="receipt-label">Session Duration:</span>
                <span style={{ fontWeight: 600 }}>{bookingState.duration} Mins</span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '20px', paddingTop: '16px' }}>
              <div className="summary-item">
                <span className="receipt-label">Session Fee:</span>
                <span>${bookingState.price}.00</span>
              </div>
              <div className="summary-item" style={{ borderBottom: 'none' }}>
                <span className="receipt-label">Service Tax:</span>
                <span>$0.00 (Inclusive)</span>
              </div>
              <div className="summary-item total">
                <span>Total Amount:</span>
                <span>${bookingState.price}.00</span>
              </div>
            </div>

            <button
              onClick={handleConfirmBooking}
              className="btn btn-primary btn-accent"
              style={{ width: '100%', marginTop: '24px' }}
              disabled={confirming || timeLeft === 0}
            >
              <span>{confirming ? 'Securing Booking...' : 'Confirm My Booking'}</span>
            </button>

            <div style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px' }}>
              By clicking confirm, you agree to our 24-hour cancellation policy.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
