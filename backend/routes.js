import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User, Service, BookingSlot, Booking } from './models.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'kineticage_secret_key_12345';

// Middleware to verify JWT token
export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided, authorization denied' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Find user in database
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ message: 'Token is invalid or expired' });
  }
};

// Middleware to verify Admin role
export const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Admin role required.' });
  }
};

// ================= AUTH ROUTES =================

// Register User
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;
    
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || '',
      role: role || 'customer'
    });

    // Create token
    const token = jwt.sign({ id: newUser._id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Registration failed', error: error.message });
  }
});

// Login User
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

// Get current user details
router.get('/auth/me', authMiddleware, async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role
    }
  });
});

// ================= SERVICES ROUTES =================

// Get all services
router.get('/services', async (req, res) => {
  try {
    const services = await Service.find({});
    res.json(services);
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({ message: 'Failed to retrieve services' });
  }
});

// Get single service by ID
router.get('/services/:id', async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(service);
  } catch (error) {
    console.error('Get service detail error:', error);
    res.status(500).json({ message: 'Failed to retrieve service details' });
  }
});

// Create new service (Admin only, or seeded automatically)
router.post('/services', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { title, category, duration, price, description, imageUrl, isFeatured, isNew } = req.body;
    
    const newService = await Service.create({
      title,
      category,
      duration: Number(duration),
      price: Number(price),
      description,
      imageUrl: imageUrl || '',
      isFeatured: !!isFeatured,
      isNew: !!isNew
    });

    res.status(201).json(newService);
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ message: 'Failed to create service', error: error.message });
  }
});

// ================= SLOTS ROUTES (DOUBLE-BOOKING PREVENTION) =================

// Get available slots for a service and date
router.get('/slots', async (req, res) => {
  try {
    const { serviceId, date } = req.query;
    if (!serviceId || !date) {
      return res.status(400).json({ message: 'serviceId and date are required' });
    }

    // Default slots template
    const defaultSlots = [
      "09:00 AM - 10:00 AM",
      "10:00 AM - 11:00 AM",
      "11:00 AM - 12:00 PM",
      "01:00 PM - 02:00 PM",
      "02:00 PM - 03:00 PM",
      "03:00 PM - 04:00 PM",
      "04:00 PM - 05:00 PM"
    ];

    // Find existing database slots for this service and date
    const dbSlots = await BookingSlot.find({ serviceId, date });

    const now = new Date();

    // Map default slots to their current status
    const slotsResponse = defaultSlots.map(timeStr => {
      const dbSlot = dbSlots.find(s => s.timeSlot === timeStr);
      
      if (!dbSlot) {
        return { timeSlot: timeStr, status: 'available' };
      }

      // Check if slot is locked and if lock has expired
      if (dbSlot.status === 'locked') {
        const lockedUntil = new Date(dbSlot.lockedUntil);
        if (lockedUntil < now) {
          // Lock has expired, it is available
          return { timeSlot: timeStr, status: 'available' };
        } else {
          return { 
            timeSlot: timeStr, 
            status: 'locked', 
            lockedBy: dbSlot.lockedBy,
            lockedUntil: dbSlot.lockedUntil
          };
        }
      }

      return { timeSlot: timeStr, status: dbSlot.status };
    });

    res.json(slotsResponse);
  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ message: 'Failed to load slots' });
  }
});

// Lock a slot temporarily (10 minutes) for checkout process
router.post('/slots/lock', authMiddleware, async (req, res) => {
  try {
    const { serviceId, date, timeSlot } = req.body;
    const userId = req.user._id;

    if (!serviceId || !date || !timeSlot) {
      return res.status(400).json({ message: 'serviceId, date, and timeSlot are required' });
    }

    const now = new Date();
    const lockDuration = 10 * 60 * 1000; // 10 minutes in milliseconds
    const lockedUntil = new Date(now.getTime() + lockDuration);

    // Look for existing slot entry
    const existingSlot = await BookingSlot.findOne({ serviceId, date, timeSlot });

    if (existingSlot) {
      // If booked, reject
      if (existingSlot.status === 'booked') {
        return res.status(409).json({ message: 'This slot has already been booked by another user' });
      }

      // If locked by someone else, check if lock has expired
      if (existingSlot.status === 'locked' && existingSlot.lockedBy !== userId) {
        const expires = new Date(existingSlot.lockedUntil);
        if (expires > now) {
          return res.status(409).json({ message: 'This slot is temporarily locked by another user completing checkout' });
        }
      }

      // If it is available, or locked by the current user, or lock is expired: we can lock it
      await BookingSlot.updateOne(
        { _id: existingSlot._id },
        { 
          $set: {
            status: 'locked',
            lockedBy: userId,
            lockedUntil: lockedUntil
          }
        }
      );
    } else {
      // Create a new slot record with locked status
      try {
        await BookingSlot.create({
          serviceId,
          date,
          timeSlot,
          status: 'locked',
          lockedBy: userId,
          lockedUntil: lockedUntil
        });
      } catch (err) {
        // Handle duplicate key index race conditions
        if (err.code === 11000) {
          return res.status(409).json({ message: 'This slot was just locked by another user. Please choose another.' });
        }
        throw err;
      }
    }

    res.json({
      message: 'Slot successfully locked for 10 minutes',
      lockedUntil: lockedUntil.toISOString()
    });
  } catch (error) {
    console.error('Lock slot error:', error);
    res.status(500).json({ message: 'Failed to lock slot', error: error.message });
  }
});

// Release a slot lock manually (e.g. if user cancels checkout)
router.post('/slots/release', authMiddleware, async (req, res) => {
  try {
    const { serviceId, date, timeSlot } = req.body;
    const userId = req.user._id;

    if (!serviceId || !date || !timeSlot) {
      return res.status(400).json({ message: 'serviceId, date, and timeSlot are required' });
    }

    const slot = await BookingSlot.findOne({ serviceId, date, timeSlot });
    if (slot && slot.status === 'locked' && slot.lockedBy === userId) {
      await BookingSlot.updateOne({ _id: slot._id }, { $set: { status: 'available' } });
      return res.json({ message: 'Slot lock released' });
    }

    res.json({ message: 'No active lock found for this user/slot combination' });
  } catch (error) {
    console.error('Release slot error:', error);
    res.status(500).json({ message: 'Failed to release slot lock' });
  }
});

// ================= BOOKING ROUTES =================

// Create booking (must verify slot lock first)
router.post('/bookings', authMiddleware, async (req, res) => {
  try {
    const { serviceId, date, timeSlot, paymentMethod, totalAmount } = req.body;
    const userId = req.user._id;

    if (!serviceId || !date || !timeSlot || !paymentMethod || !totalAmount) {
      return res.status(400).json({ message: 'All booking fields are required' });
    }

    const now = new Date();

    // Check if slot is locked/booked
    const slot = await BookingSlot.findOne({ serviceId, date, timeSlot });
    
    if (!slot) {
      return res.status(400).json({ message: 'No slot hold found. Please lock the slot before booking.' });
    }

    if (slot.status === 'booked') {
      return res.status(409).json({ message: 'This slot is already booked by another user.' });
    }

    if (slot.status === 'locked') {
      // Ensure lock is held by current user and has not expired
      if (slot.lockedBy !== userId) {
        return res.status(400).json({ message: 'This slot is locked by another user.' });
      }
      
      const expires = new Date(slot.lockedUntil);
      if (expires < now) {
        return res.status(400).json({ message: 'Your booking hold has expired. Please select the slot again.' });
      }
    }

    // Final database-level double booking check:
    // Create the booking entry. Use try-catch for unique compound index.
    let booking;
    try {
      booking = await Booking.create({
        userId,
        serviceId,
        date,
        timeSlot,
        paymentMethod,
        paymentStatus: paymentMethod === 'card' ? 'paid' : 'pending',
        totalAmount: Number(totalAmount),
        status: 'confirmed'
      });
    } catch (dbErr) {
      // Handles race condition
      if (dbErr.code === 11000) {
        return res.status(409).json({ message: 'This slot is already booked.' });
      }
      throw dbErr;
    }

    // Update slot status to booked
    await BookingSlot.updateOne(
      { _id: slot._id },
      { 
        $set: { 
          status: 'booked',
          lockedBy: null,
          lockedUntil: null
        }
      }
    );

    // Populate service name for the return value
    const service = await Service.findById(serviceId);

    res.status(201).json({
      message: 'Booking confirmed successfully!',
      booking: {
        ...booking,
        serviceTitle: service ? service.title : 'Wellness Service'
      }
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Failed to complete booking', error: error.message });
  }
});

// Get authenticated user's bookings
router.get('/bookings/my-bookings', authMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id });
    
    // Enrich bookings with Service details
    const services = await Service.find({});
    
    const enrichedBookings = bookings.map(b => {
      const service = services.find(s => s._id === b.serviceId);
      return {
        ...b,
        serviceTitle: service ? service.title : 'Wellness Service',
        serviceImage: service ? service.imageUrl : '',
        duration: service ? service.duration : 60
      };
    });

    // Sort by date/time (most recent booking details or upcoming first)
    enrichedBookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json(enrichedBookings);
  } catch (error) {
    console.error('Get my bookings error:', error);
    res.status(500).json({ message: 'Failed to retrieve bookings' });
  }
});

// Cancel a booking
router.post('/bookings/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Ensure it belongs to the user or admin
    if (booking.userId !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized action' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    // Update booking status
    await Booking.findByIdAndUpdate(req.params.id, { $set: { status: 'cancelled' } });

    // Mark slot as available again
    await BookingSlot.updateOne(
      { serviceId: booking.serviceId, date: booking.date, timeSlot: booking.timeSlot },
      { $set: { status: 'available' } }
    );

    res.json({ message: 'Booking successfully cancelled' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: 'Failed to cancel booking' });
  }
});

// Reschedule booking
router.post('/bookings/:id/reschedule', authMiddleware, async (req, res) => {
  try {
    const { newDate, newTimeSlot } = req.body;
    if (!newDate || !newTimeSlot) {
      return res.status(400).json({ message: 'New date and time slot are required' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.userId !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Check if new slot is booked or locked
    const newSlot = await BookingSlot.findOne({ serviceId: booking.serviceId, date: newDate, timeSlot: newTimeSlot });
    const now = new Date();
    
    if (newSlot) {
      if (newSlot.status === 'booked') {
        return res.status(409).json({ message: 'The new selected slot is already booked.' });
      }
      if (newSlot.status === 'locked' && new Date(newSlot.lockedUntil) > now && newSlot.lockedBy !== req.user._id) {
        return res.status(409).json({ message: 'The new slot is currently locked by another user.' });
      }
    }

    // Step 1: Release old slot
    await BookingSlot.updateOne(
      { serviceId: booking.serviceId, date: booking.date, timeSlot: booking.timeSlot },
      { $set: { status: 'available' } }
    );

    // Step 2: Book new slot
    if (newSlot) {
      await BookingSlot.updateOne(
        { _id: newSlot._id },
        { $set: { status: 'booked', lockedBy: null, lockedUntil: null } }
      );
    } else {
      await BookingSlot.create({
        serviceId: booking.serviceId,
        date: newDate,
        timeSlot: newTimeSlot,
        status: 'booked'
      });
    }

    // Step 3: Update booking record
    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      { 
        $set: { 
          date: newDate, 
          timeSlot: newTimeSlot 
        } 
      },
      { new: true }
    );

    res.json({ message: 'Booking rescheduled successfully', booking: updatedBooking });
  } catch (error) {
    console.error('Reschedule booking error:', error);
    res.status(500).json({ message: 'Failed to reschedule booking', error: error.message });
  }
});

// ================= ADMIN ROUTES =================

// Get all bookings
router.get('/admin/bookings', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({});
    const services = await Service.find({});
    const users = await User.find({});

    const enriched = bookings.map(b => {
      const service = services.find(s => s._id === b.serviceId);
      const user = users.find(u => u._id === b.userId);
      return {
        ...b,
        serviceTitle: service ? service.title : 'Wellness Service',
        userName: user ? user.name : 'Unknown User',
        userEmail: user ? user.email : 'No email'
      };
    });

    enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(enriched);
  } catch (error) {
    console.error('Admin get bookings error:', error);
    res.status(500).json({ message: 'Failed to retrieve bookings' });
  }
});

// Get admin dashboard stats
router.get('/admin/dashboard-stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const bookings = await Booking.find({});
    const services = await Service.find({});
    const users = await User.find({});

    const totalRevenue = bookings
      .filter(b => b.status === 'confirmed' && b.paymentStatus === 'paid')
      .reduce((sum, b) => sum + b.totalAmount, 0);

    const activeBookingsCount = bookings.filter(b => b.status === 'confirmed').length;

    res.json({
      totalServices: services.length,
      totalUsers: users.filter(u => u.role !== 'admin').length,
      totalBookings: bookings.length,
      activeBookings: activeBookingsCount,
      totalRevenue
    });
  } catch (error) {
    console.error('Admin dashboard stats error:', error);
    res.status(500).json({ message: 'Failed to load statistics' });
  }
});

export default router;
