import express from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { sanitizeObject } from './utils/sanitize.js';
import healthRoutes from './routes/healthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import connectionRoutes from './routes/connectionRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import collaborationRoutes from './routes/collaborationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import githubRoutes from './routes/githubRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import storyRoutes from './routes/storyRoutes.js';
import videoRoutes from './routes/videoRoutes.js';

const app = express();

// Trust first proxy (e.g. Render) so rate limiting uses accurate client IPs
app.set('trust proxy', 1);

// Security headers (allow cross-origin resource loading for uploaded media)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Dynamic CORS
const allowedOrigins = Array.from(
  new Set([
    ...(process.env.CLIENT_URL
      ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
      : []),
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost',
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Express 5-safe in-place NoSQL injection sanitization
app.use((req, res, next) => {
  if (req.body) sanitizeObject(req.body);
  if (req.query) sanitizeObject(req.query);
  if (req.params) sanitizeObject(req.params);
  next();
});

// Serve local uploaded files when Cloudinary is not configured
app.use('/uploads', express.static(path.resolve('uploads')));

// Rate limiting
if (process.env.NODE_ENV !== 'test') {
  app.use('/api', apiLimiter);
}

// Routes
app.use('/api/v1', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/profiles', profileRoutes);
app.use('/api/v1/connections', connectionRoutes);
app.use('/api/v1/posts', postRoutes);
app.use('/api/v1/comments', commentRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/collaborations', collaborationRoutes);
app.use('/api/v1/chat', chatRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/github', githubRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/stories', storyRoutes);
app.use('/api/v1/videos', videoRoutes);

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

export default app;
