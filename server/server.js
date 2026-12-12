require('dotenv').config();
const fs = require('fs');
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { ensureDefaultAdmin } = require('./utils/seed');
const initSocket = require('./socket/socketHandler');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
const server = http.createServer(app);

app.set('trust proxy', 1);

const allowedOrigins = [
  ...(process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  process.env.RENDER_EXTERNAL_URL,
].filter(Boolean);

const corsOrigin = (origin, callback) => {
  if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  return callback(new Error(`Origin ${origin} not allowed by CORS`));
};

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static uploads directory for avatars, group pictures, and chat attachments
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check (also used by Render healthCheckPath)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'CHATWAVE API', timestamp: new Date().toISOString() });
});

// REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

app.use(errorHandler);

// Serve Vite-built React client in production / single-service deployments (e.g., Render)
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');
if (process.env.SERVE_CLIENT !== 'false' && fs.existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(clientIndexPath);
  });
}

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});
app.set('io', io);
initSocket(io);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(async () => {
    await ensureDefaultAdmin();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`CHATWAVE server listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start CHATWAVE server:', err);
    process.exit(1);
  });
