const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();

// Verify required environment variables
if (!process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables.');
  console.error('Please create a .env file with JWT_SECRET=your-secret-key');
  process.exit(1);
}

// Security Middleware
app.use(helmet()); // Adds various HTTP headers for security

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api/', limiter);

// Auth route specific rate limiting (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 auth requests per windowMs
  message: 'Too many authentication attempts, please try again later.',
});

// CORS
app.use(cors());

// Body parser with size limits
app.use(express.json({ limit: '10mb' }));

// Database Connection
const connectDB = async () => {
  if (process.env.USE_DYNAMODB === 'true') {
    console.log('Using AWS DynamoDB as database. Skipping MongoDB connection.');
    return;
  }

  try {
    const connString = process.env.MONGO_URI || 'mongodb://localhost:27017/mycyclecare';
    await mongoose.connect(connString, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${connString}`);
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
       console.error('MongoDB Connection Error in Production:', err.message);
       // In production, we want to fail if DB doesn't connect
       throw err; 
    }
    
    console.warn('Local MongoDB connection failed, starting in-memory database...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      
      await mongoose.connect(uri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      console.log(`MongoDB In-Memory Connected: ${uri}`);
    } catch (memoryErr) {
         console.error('MongoDB Connection Error:', memoryErr.message);
         process.exit(1);
    }
  }
};

connectDB();

// Routes - Apply stricter rate limiting to auth routes
const aiRoutes = require('./routes/aiRoutes');
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/ai', aiRoutes);
app.use('/api/cycles', require('./routes/cycles'));
app.use('/api/moods', require('./routes/moods'));

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
}

module.exports = app;
