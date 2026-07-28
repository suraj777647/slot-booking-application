import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, Printer, Calendar, ArrowRight, ShieldCheck, Heart } from 'lucide-react';

const Confirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const bookingData = location.state;

  // Redirect to home if accessed directly without booking state
  useEffect(() => {
    if (!bookingData || !bookingData.booking) {
      navigate('/');
    }
  }, [bookingData, navigate]);

  if (!bookingData || !bookingData.booking) {
    return null;
  }

  const { booking, serviceTitle, price, date, timeSlot, paymentMethod } = bookingData;

  const handlePrint = () => {
    window.print();
  };

  const getPaymentLabel = (method) => {
    if (method === 'card') return 'Credit / Debit Card (Paid)';
    if (method === 'insurance') return 'Health Insurance Claim (Pending)';
    return 'Pay at Clinic Desk (Pending)';
  };

  return (
    <div className="container" style={{ padding: '40px 0' }}>
      <div className="confirmation-container" role="main" aria-label="Booking Confirmation Success">
        <div className="success-icon-wrapper">
          <CheckCircle size={48} />
        </div>

        <h1 style={{ color: 'var(--color-primary)', fontSize: '32px', marginBottom: '8px' }}>
          Booking Confirmed!
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Thank you for choosing KineticAge. Your wellness slot is securely reserved.
        </p>

        {/* Printable Ticket Receipt */}
        <div className="ticket-receipt" id="printable-receipt">
          <div style={{ textAlign: 'center', borderBottom: '1px dashed var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '18px', color: 'var(--color-primary)' }}>KINETICAGE WELLNESS RECEIPT</h2>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Booking ID: {booking._id}</span>
          </div>

          <div className="receipt-row">
            <span className="receipt-label">Wellness Service:</span>
            <span className="receipt-val">{serviceTitle}</span>
          </div>

          <div className="receipt-row">
            <span className="receipt-label">Scheduled Date:</span>
            <span className="receipt-val">
              {new Date(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
          </div>

          <div className="receipt-row">
            <span className="receipt-label">Scheduled Time:</span>
            <span className="receipt-val">{timeSlot}</span>
          </div>

          <div className="receipt-row">
            <span className="receipt-label">Payment Method:</span>
            <span className="receipt-val">{getPaymentLabel(paymentMethod)}</span>
          </div>

          <div className="receipt-row" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '16px', fontWeight: 'bold' }}>
            <span className="receipt-label" style={{ color: 'var(--text-primary)' }}>Amount Charged:</span>
            <span className="receipt-val" style={{ color: 'var(--color-primary)', fontSize: '18px' }}>${price}.00</span>
          </div>

          {/* Barcode Mockup for Clinic Check-in */}
          <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <div style={{ height: '40px', width: '100%', maxWidth: '240px', background: 'repeating-linear-gradient(90deg, #1f2c2b, #1f2c2b 2px, transparent 2px, transparent 6px, #1f2c2b 6px, #1f2c2b 10px)' }} aria-hidden="true"></div>
            <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '2px' }}>* {booking._id} *</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '32px' }}>
          <button 
            onClick={handlePrint} 
            className="btn btn-secondary" 
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
            aria-label="Print this receipt"
          >
            <Printer size={18} />
            <span>Print Receipt</span>
          </button>
          
          <Link 
            to="/dashboard" 
            className="btn btn-primary" 
            style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
          >
            <span>Go to Dashboard</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        <div style={{ marginTop: '40px', padding: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <Heart size={16} style={{ color: 'var(--color-accent)' }} />
          <span>Need to cancel or reschedule? You can manage bookings anytime via your Dashboard up to 24h prior.</span>
        </div>
      </div>
    </div>
  );
};

export default Confirmation;
