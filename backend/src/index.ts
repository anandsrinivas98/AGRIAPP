import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import { config } from './config';
import { errorHandler, notFound } from './middleware/errorHandler';
import { setupSocketIO } from './services/socketService';
import { cacheService } from './services/cacheService';
import { initializeCronJobs } from './services/cronService';
import routes from './routes';
import apiV1Routes from './api/v1';

const app = express();
const server = createServer(app);

// Build allowed origins list (used by both Express CORS and Socket.IO)
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://agriapp-one.vercel.app',
  /https:\/\/agriapp-.*\.vercel\.app$/,
  'http://localhost:3000',
  process.env.ALLOWED_ORIGIN_1,
  process.env.ALLOWED_ORIGIN_2,
].filter(Boolean) as (string | RegExp)[];

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = allowedOrigins.some(o =>
        typeof o === 'string' ? o === origin : o.test(origin)
      );
      callback(null, allowed ? origin : false);
    },
    credentials: true,
  },
});

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AgriSense API',
      version: '1.0.0',
      description: 'AI Crop Recommendation System API',
    },
    servers: [
      {
        url: config.api.baseUrl,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.ts', './src/models/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Trust proxy (required for Render and other reverse-proxy deployments)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
console.log('🔧 CORS configured for origins:', allowedOrigins);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // allow non-browser requests
    const allowed = allowedOrigins.some(o =>
      typeof o === 'string' ? o === origin : o.test(origin)
    );
    callback(null, allowed ? origin : false);
  },
  credentials: true,
}));

// Rate limiting (disabled in development)
if (config.env === 'production') {
  const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.maxRequests,
    message: 'Too many requests from this IP, please try again later.',
  });
  app.use('/api/', limiter);
} else {
  console.log('⚠️  Rate limiting disabled in development mode');
}

// Body parsing middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Logging
if (config.env !== 'test') {
  app.use(morgan('combined'));
}

// API Documentation (Available in non-production environments or when ENABLE_SWAGGER=true)
if (config.env !== 'production' || process.env.ENABLE_SWAGGER === 'true') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/swagger.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
}

// Root route
app.get('/', (req, res) => {
  res.json({ status: 'AgriSense API is running', version: '1.0.0' });
});

// Health check
app.get('/health', async (req, res) => {
  const cacheHealthy = await cacheService.healthCheck();
  
  res.json({
    status: cacheHealthy ? 'OK' : 'DEGRADED',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.env,
    services: {
      cache: cacheHealthy ? 'healthy' : 'unhealthy',
    },
  });
});

// Routes
app.use('/api/v1', apiV1Routes); // New organized API structure
app.use('/api', routes); // Legacy routes for backward compatibility

// Static files (uploads) with strict security headers
app.use('/uploads', (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'");
  next();
}, express.static('uploads', {
  dotfiles: 'ignore',
  setHeaders: (res, filePath) => {
    if (!filePath.match(/\.(jpg|jpeg|png|webp)$/i)) {
      res.setHeader('Content-Disposition', 'attachment');
    }
  }
}));

// Socket.IO setup
setupSocketIO(io);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Initialize cache service
const initializeServices = async () => {
  try {
    await cacheService.connect();
    console.log('✅ Cache service initialized');
  } catch (error) {
    console.error('⚠️  Cache service initialization failed:', error);
    console.log('⚠️  Server will continue without caching');
  }

  // Initialize cron jobs
  try {
    initializeCronJobs();
  } catch (error) {
    console.error('⚠️  Cron jobs initialization failed:', error);
  }
};

// Start server (only in non-test mode)
if (config.env !== 'test') {
  const PORT = config.port;
  server.listen(PORT, async () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
    
    // Initialize services after server starts
    await initializeServices();
    
    // Initialize labour scheduling alert system
    try {
      const { default: labourSchedulingService } = await import('./services/labourSchedulingService');
      labourSchedulingService.initializeAlertSystem();
      console.log('✅ Labour scheduling alert system initialized');
    } catch (error) {
      console.error('⚠️  Labour scheduling initialization failed:', error);
    }
  });
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  // Disconnect cache service
  await cacheService.disconnect();
  
  server.close(() => {
    console.log('Process terminated');
  });
});

export { app, io };


