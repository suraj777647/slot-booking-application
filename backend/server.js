import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './routes.js';
import { User, Service, BookingSlot } from './models.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/kineticage';

app.use(cors());
app.use(express.json());

// Set up database connection (Mongoose or Fallback)
global.dbConnected = false;

async function connectDb() {
  try {
    console.log('Attempting to connect to MongoDB...');
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 3000 // Timeout fast if local mongo is not running
    });
    global.dbConnected = true;
    console.log('MongoDB connected successfully!');
  } catch (error) {
    console.warn('MongoDB connection failed. Falling back to local JSON database storage.');
    console.log('Connection error details:', error.message);
    global.dbConnected = false;
  }
}

// Seed service data helper
async function seedData() {
  try {
    // Check if services exist
    const servicesCount = await Service.find({});
    if (servicesCount.length === 0) {
      console.log('Seeding initial wellness services...');
      const sampleServices = [
        {
          title: 'Physiotherapy Consultation',
          category: 'Physiotherapy',
          duration: 45,
          price: 75,
          description: 'Personalized physiotherapy assessment and treatment plan focusing on mobility, pain relief, and muscular rehabilitation. Ideal for chronic pain management, stroke recovery support, and orthopedic pre/post rehab.',
          imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=400',
          isFeatured: true,
          isNew: false
        },
        {
          title: 'Senior Yoga & Flexibility',
          category: 'Senior Yoga',
          duration: 60,
          price: 30,
          description: 'Gentle, slow-paced yoga class specifically designed for seniors. Incorporates modified poses, breathing techniques, and joint flexibility movements to improve balance, strength, and range of motion.',
          imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=400',
          isFeatured: true,
          isNew: false
        },
        {
          title: 'Mobility & Gait Assessment',
          category: 'Mobility Assessment',
          duration: 30,
          price: 50,
          description: 'Comprehensive evaluation of walking pattern, joint function, and balance. Includes a report identifying mobility limitations, fall risk factors, and recommended exercises.',
          imageUrl: 'https://images.unsplash.com/photo-1579684389782-64d84b5e902a?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: true
        },
        {
          title: 'Strength & Balance Training',
          category: 'Strength Training',
          duration: 50,
          price: 45,
          description: 'Low-impact strength and core training tailored for older adults. Focuses on leg strength, core stability, and upper-body stamina to support daily functional activities.',
          imageUrl: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=400',
          isFeatured: true,
          isNew: false
        },
        {
          title: 'Fall Prevention Workshop',
          category: 'Fall Prevention',
          duration: 90,
          price: 20,
          description: 'Interactive session educating seniors and caregivers on home safety modification, quick reaction balance exercises, and safe transfers. Includes a fall safety check list.',
          imageUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: true
        },
        {
          title: 'In-Home Senior Care Consultation',
          category: 'Home Consultation',
          duration: 60,
          price: 60,
          description: 'A licensed physical therapist or eldercare expert visits your residence to conduct an environment risk assessment, suggest assistive equipment, and set up a customized home-exercise chart.',
          imageUrl: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: false
        },
        {
          title: 'Cardiac Rehabilitation Support',
          category: 'Rehabilitation',
          duration: 60,
          price: 80,
          description: 'Supervised cardiac rehab support with blood pressure monitoring, tailored aerobic exercises, and dietary wellness tips to help you recover healthily from recent heart complications.',
          imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: false
        },
        {
          title: 'Holistic Wellness Program',
          category: 'Wellness Programs',
          duration: 60,
          price: 40,
          description: 'Includes meditation guides, nutritional wellness reviews, light stretching, and cognitive games to promote comprehensive mental and physical well-being.',
          imageUrl: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=400',
          isFeatured: false,
          isNew: false
        }
      ];

      for (const service of sampleServices) {
        await Service.create(service);
      }
      console.log('Seeded sample services successfully.');
    }

    // Seed default admin user if not exists
    const adminEmail = 'admin@kineticage.com';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      console.log('Creating default admin account...');
      const bcrypt = (await import('bcryptjs')).default;
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        name: 'KineticAge Admin',
        email: adminEmail,
        password: hashedPassword,
        phone: '1-800-KINETIC',
        role: 'admin'
      });
      console.log(`Seeded admin credentials: ${adminEmail} / admin123`);
    }

    // Seed a default test customer account
    const customerEmail = 'senior@gmail.com';
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (!existingCustomer) {
      console.log('Creating default customer account...');
      const bcrypt = (await import('bcryptjs')).default;
      const hashedPassword = await bcrypt.hash('senior123', 10);
      await User.create({
        name: 'Arthur Pendelton',
        email: customerEmail,
        password: hashedPassword,
        phone: '555-0199',
        role: 'customer'
      });
      console.log(`Seeded customer credentials: ${customerEmail} / senior123`);
    }
  } catch (err) {
    console.error('Error seeding database:', err);
  }
}

// API Routes setup
app.use('/api', routes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to the KineticAge Slot Booking API', databaseConnected: global.dbConnected });
});

// Periodic worker to release expired slot locks
// Runs every 10 seconds to maintain slot booking integrity
setInterval(async () => {
  try {
    const now = new Date();
    // Find slots that are locked and lockedUntil has passed
    const expiredSlots = await BookingSlot.find({
      status: 'locked',
      lockedUntil: { $lt: now }
    });

    if (expiredSlots.length > 0) {
      console.log(`Background Lock Cleaner: Releasing ${expiredSlots.length} expired slot locks`);
      for (const slot of expiredSlots) {
        await BookingSlot.updateOne(
          { _id: slot._id },
          { $set: { status: 'available', lockedBy: null, lockedUntil: null } }
        );
      }
    }
  } catch (err) {
    console.error('Error running expired slot locks cleaner:', err);
  }
}, 10000);

// Initialize DB and Start Server
async function startServer() {
  await connectDb();
  await seedData(); // Seed sample data if collections are empty

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
