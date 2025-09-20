import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import { errorHandler, notFound } from './middleware/error';

// Routes
import propertyRoutes from './routes/properties';
// import tenantRoutes from './routes/tenants';
import authRoutes from './routes/auth';
import masterDataRoutes from './routes/master-data';

// Load environment variables
dotenv.config();

// Create Express app
const app: Application = express();

// Initialize Prisma client
// const prisma = new PrismaClient();

// Trust proxy (important for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:5173' // Vite default port
  ],
  credentials: true,
  optionsSuccessStatus: 200
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/master', masterDataRoutes);
app.use('/api/properties', propertyRoutes);
// app.use('/api/tenants', tenantRoutes);

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'Real Estate Multi-Tenant API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      masterData: '/api/master',
      properties: '/api/properties',
      // tenants: '/api/tenants',
      health: '/health'
    },
    masterDataEndpoints: {
      propertyTypes: '/api/master/types',
      propertyCategories: '/api/master/categories'
    },
    documentation: 'See README.md for API documentation'
  });
});

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(async () => {
    // await prisma.$disconnect();
    console.log('Process terminated');
  });
});

export default app;
