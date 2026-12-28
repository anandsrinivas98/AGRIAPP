import dotenv from 'dotenv';

dotenv.config();

const env = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || (env === 'test' ? 'test-jwt-secret-key-12345' : '');
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || (env === 'test' ? 'test-jwt-refresh-secret-key-67890' : '');

if (!jwtSecret || jwtSecret === 'your-super-secret-jwt-key' || jwtSecret === 'dev-only-insecure-secret-key-change-me') {
  if (env !== 'test') {
    console.warn('⚠️  WARNING: Using fallback or default JWT_SECRET. Set JWT_SECRET in .env for production/development security.');
  }
}

export const config = {
  env,
  port: parseInt(process.env.PORT || '5000', 10),
  
  database: {
    url: process.env.DATABASE_URL || 'postgresql://agrisense:password@localhost:5432/agrisense',
  },
  
  jwt: {
    secret: jwtSecret,
    refreshSecret: jwtRefreshSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d', // Legacy web cookie JWT TTL
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m', // Mobile/v1 short-lived access token
    accessExpiresInSeconds: parseInt(process.env.JWT_ACCESS_EXPIRES_SECONDS || '900', 10),
    refreshExpiresInDays: parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS || '30', 10),
  },

  market: {
    agmarknetApiKey: process.env.AGMARKNET_API_KEY || '',
    agmarknetBaseUrl: process.env.AGMARKNET_API_URL || 'https://api.data.gov.in/resource',
    agmarknetResourceId: process.env.AGMARKNET_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070',
    ogdApiKey: process.env.OGD_API_KEY || '',
    cacheTtlSeconds: parseInt(process.env.MARKET_CACHE_TTL_SECONDS || '900', 10),
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:5000',
  },
  
  frontend: {
    url: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
  
  ml: {
    serviceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  },
  
  external: {
    openWeatherApiKey: process.env.OPENWEATHER_API_KEY,
    mapboxToken: process.env.MAPBOX_ACCESS_TOKEN,
    soilGridsApiKey: process.env.SOILGRIDS_API_KEY,
  },
  
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB
    uploadDir: process.env.UPLOAD_DIR || './uploads',
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  
  email: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
};