const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const cluster = require('cluster');
const os = require('os');
const http = require('http');
const { connectToDatabase } = require('./Connection');
const authRoute = require('./Routes/authRoute');
const publicRoutes = require('./Routes/publicRoutes');
const adminRoutes = require('./Routes/adminRoutes');
const { apiLimiter } = require('./Middlewares/security');

const PORT = process.env.PORT || 3000;
const shouldUseCluster = process.env.NODE_ENV === 'production' && process.env.USE_CLUSTER === 'true';
const workerCount = Number(process.env.WORKERS || Math.min(os.cpus().length, 4));

function buildCacheKey(req) {
  const params = new URLSearchParams();
  Object.keys(req.query || {}).sort().forEach((key) => {
    const value = req.query[key];
    if (value !== undefined && value !== null) {
      params.set(key, String(value));
    }
  });

  if (req.path === '/api/public/internships') {
    params.set('page', params.get('page') || 'internships');
    params.set('isPublished', params.get('isPublished') || 'true');
  }

  if (req.path === '/api/public/projects') {
    params.set('isPublished', params.get('isPublished') || 'true');
  }

  if (req.path === '/api/public/team') {
    params.set('isPublished', params.get('isPublished') || 'true');
  }

  return `${req.path}?${params.toString()}`;
}

function createApp() {
  const app = express();
  const publicCache = new Map();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const configuredOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://arohaninfotech-frontend.onrender.com',
    'https://arohaninfotech.com',
    'https://www.arohaninfotech.com',
    ...configuredOrigins,
  ];

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });

    if (process.env.NODE_ENV === 'production') {
      res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    next();
  });

  app.use((req, res, next) => {
    const origin = req.get('Origin');
    const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (isUnsafeMethod && origin && !allowedOrigins.includes(origin)) {
      return res.status(403).json({ success: false, message: 'Request origin is not allowed' });
    }

    return next();
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }

        return callback(null, allowedOrigins.includes(origin));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', (req, res, next) => {
    const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (isUnsafeMethod && req.cookies.uid && !req.get('Origin')) {
      return res.status(403).json({ success: false, message: 'A request origin is required for this operation' });
    }

    return next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', apiLimiter);
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.use((req, res, next) => {
    if (req.method !== 'GET' || !req.path.startsWith('/api/public/')) {
      return next();
    }

    const cacheKey = buildCacheKey(req);
    const cachedEntry = publicCache.get(cacheKey);

    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      res.set('X-Cache', 'HIT');
      res.set('Cache-Control', 'public, max-age=30');
      return res.json(cachedEntry.body);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300 && body?.success === true && Array.isArray(body.data)) {
        const now = Date.now();
        for (const [key, entry] of publicCache) {
          if (entry.expiresAt <= now) {
            publicCache.delete(key);
          }
        }
        if (publicCache.size >= 50) {
          publicCache.delete(publicCache.keys().next().value);
        }
        publicCache.set(cacheKey, {
          body,
          expiresAt: now + 30_000,
        });
        res.set('X-Cache', 'MISS');
        res.set('Cache-Control', 'public, max-age=30');
      }

      return originalJson(body);
    };

    next();
  });

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });

  app.use('/api/Users', authRoute);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);

  app.get('/health', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.status(200).json({ status: 'ok' });
  });

  app.get('/', (req, res) => {
    res.send('Arohan backend running');
  });

  // 404 handler
  app.use((req, res) => {
    console.log(`[404] No handler found for ${req.method} ${req.path}`);
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    console.error(`[${req.method} ${req.path}] Request failed:`, error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode && error.statusCode < 500 ? error.message : 'An unexpected server error occurred',
    });
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  if (shouldUseCluster && cluster.isPrimary) {
    console.log(`Starting master process with ${workerCount} workers`);
    for (let index = 0; index < workerCount; index += 1) {
      cluster.fork();
    }

    cluster.on('exit', (worker) => {
      console.log(`Worker ${worker.process.pid} exited. Restarting...`);
      cluster.fork();
    });
  } else {
    const server = http.createServer(app);
    server.keepAliveTimeout = 65_000;
    server.headersTimeout = 70_000;

    connectToDatabase()
      .then(() => {
        server.listen(PORT, '0.0.0.0', () => {
          console.log(`Server started at PORT : ${PORT}`);
        });
      })
      .catch((error) => {
        console.error('Unable to connect to MongoDB before startup:', error.message);
        process.exitCode = 1;
      });
  }
}

module.exports = app;