require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const db = require('./db/database');

const authRoutes     = require('./routes/auth');
const profileRoutes  = require('./routes/profile');
const recruiterRoutes = require('./routes/recruiter');
const aiRoutes       = require('./routes/ai');
const exportRoutes   = require('./routes/export');

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server calls and same-origin requests with no Origin header.
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/profile',   profileRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/ai',        aiRoutes);
app.use('/api/export',    exportRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// 404
app.use((req, res) => res.status(404).json({ error: `Route ${req.path} not found` }));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  let userCount = 0;
  try {
    userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  } catch (err) {
    console.warn('Could not check user count:', err.message);
  }

  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Database: ${process.env.DB_PATH || './data/recruiter.db'}`);
  console.log(`🌐 Allowed frontend origins: ${allowedOrigins.join(', ')}`);
  if (userCount === 0) {
    console.log('⚠️  No users found in database. Run `npm run seed` in backend to add demo accounts.');
  }
  console.log(`\nRoutes:`);
  console.log(`  POST /api/auth/register`);
  console.log(`  POST /api/auth/login`);
  console.log(`  GET  /api/auth/me`);
  console.log(`  GET  /api/profile/me`);
  console.log(`  POST /api/ai/chat`);
  console.log(`  GET  /api/recruiter/candidates`);
  console.log(`  GET  /api/export/resume\n`);
});
