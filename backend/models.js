import mongoose from 'mongoose';
import { dbFallback } from './dbFallback.js';

// Define Mongoose Schemas
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' }
}, { timestamps: true });

const ServiceSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, required: true },
  duration: { type: Number, required: true }, // in minutes
  price: { type: Number, required: true },
  description: { type: String, required: true },
  imageUrl: { type: String },
  isFeatured: { type: Boolean, default: false },
  isNew: { type: Boolean, default: false }
}, { timestamps: true });

const BookingSlotSchema = new mongoose.Schema({
  serviceId: { type: String, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  timeSlot: { type: String, required: true }, // e.g. "09:00 AM - 10:00 AM"
  status: { type: String, enum: ['available', 'locked', 'booked'], default: 'available' },
  lockedBy: { type: String }, // User._id
  lockedUntil: { type: Date }
}, { timestamps: true });

// Compound index to guarantee uniqueness of slots at the DB level
BookingSlotSchema.index({ serviceId: 1, date: 1, timeSlot: 1 }, { unique: true });

const BookingSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  serviceId: { type: String, required: true },
  date: { type: String, required: true },
  timeSlot: { type: String, required: true },
  paymentMethod: { type: String, enum: ['card', 'insurance', 'counter'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' }
}, { timestamps: true });

// Compound index to guarantee that a slot for a specific service, date, and time is never double booked
BookingSchema.index({ serviceId: 1, date: 1, timeSlot: 1 }, { unique: true });

// Register Mongoose Models if they aren't registered yet
let mongooseModels = {};
try {
  mongooseModels.User = mongoose.model('User', UserSchema);
  mongooseModels.Service = mongoose.model('Service', ServiceSchema);
  mongooseModels.BookingSlot = mongoose.model('BookingSlot', BookingSlotSchema);
  mongooseModels.Booking = mongoose.model('Booking', BookingSchema);
} catch (e) {
  // Models might already be defined in hot-reloads
  mongooseModels.User = mongoose.model('User');
  mongooseModels.Service = mongoose.model('Service');
  mongooseModels.BookingSlot = mongoose.model('BookingSlot');
  mongooseModels.Booking = mongoose.model('Booking');
}

// Proxy constructor that directs queries to Mongoose or the JSON Fallback
const makeModelProxy = (name) => {
  return new Proxy({}, {
    get(target, prop) {
      // Check if global database connection flag is set
      const isMongooseActive = global.dbConnected === true;
      const activeModel = isMongooseActive ? mongooseModels[name] : dbFallback[name];
      
      const val = activeModel[prop];
      if (typeof val === 'function') {
        return val.bind(activeModel);
      }
      return val;
    }
  });
};

export const User = makeModelProxy('User');
export const Service = makeModelProxy('Service');
export const BookingSlot = makeModelProxy('BookingSlot');
export const Booking = makeModelProxy('Booking');
export const dbSchemas = { UserSchema, ServiceSchema, BookingSlotSchema, BookingSchema };
