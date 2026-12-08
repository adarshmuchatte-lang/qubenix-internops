require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { connectDatabase } = require('./src/config/db');
const authRoutes = require('./src/routes/auth');
const internRoutes = require('./src/routes/interns');
const taskRoutes = require('./src/routes/tasks');
const dashboardRoutes = require('./src/routes/dashboard');

const app = express();
const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((v) => v.trim());
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: (origin, callback) => {
  if (!origin || clientOrigins.includes('*') || clientOrigins.includes(origin)) return callback(null, true);
  return callback(new Error('This origin is not allowed by CORS.'));
} }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('tiny'));

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok', service: 'Qubenix InternOps API', timestamp: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/interns', internRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use((_req, res) => res.status(404).json({ success: false, message: 'Endpoint not found.' }));
app.use((err, _req, res, _next) => {
  if (err?.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Some submitted data is invalid.' });
  if (err?.name === 'CastError') return res.status(400).json({ success: false, message: 'The requested record ID is invalid.' });
  if (err?.code === 11000) return res.status(409).json({ success: false, message: 'A record with that unique value already exists.' });
  if (err?.message === 'This origin is not allowed by CORS.') return res.status(403).json({ success: false, message: err.message });
  console.error(err);
  res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : (err.message || 'Internal server error.') });
});

if (require.main === module) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /replace-with|change-me/i.test(process.env.JWT_SECRET)) {
    console.error('JWT_SECRET must be set to a random string of at least 32 characters.');
    process.exit(1);
  }
  const port = Number(process.env.PORT || 5000);
  connectDatabase().then(() => app.listen(port, () => console.log(`Qubenix InternOps API listening on :${port}`))).catch((error) => {
    console.error('Could not start API:', error.message);
    process.exit(1);
  });
}

module.exports = app;
