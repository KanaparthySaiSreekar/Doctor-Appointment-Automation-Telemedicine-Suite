import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Import database and models
import { testConnection, syncDatabase } from './config/database.js';

// Import routes
import appointmentRoutes from './routes/appointment.routes.js';
import prescriptionRoutes from './routes/prescription.routes.js';
import webhookRoutes from './routes/webhook.routes.js';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());

// Raw body for webhooks (needed for signature verification)
app.use('/api/webhooks/razorpay', express.raw({ type: 'application/json' }));

// JSON parsing for other routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Static files (for serving prescription PDFs)
app.use('/prescriptions', express.static(path.join(__dirname, 'generated_prescriptions')));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Doctor Appointment System API is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/appointments', appointmentRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/webhooks', webhookRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server
const startServer = async () => {
  try {
    // Test database connection
    const dbConnected = await testConnection();

    if (!dbConnected) {
      console.error('❌ Failed to connect to database. Exiting...');
      process.exit(1);
    }

    // Sync database (create tables)
    await syncDatabase(false); // Set to true to drop and recreate tables

    // Start listening
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🏥  Doctor Appointment & Telemedicine Suite            ║
║                                                           ║
║   Server running on: http://localhost:${PORT}              ║
║   Environment: ${process.env.NODE_ENV || 'development'}                              ║
║                                                           ║
║   API Endpoints:                                          ║
║   - Health: http://localhost:${PORT}/health                ║
║   - Appointments: /api/appointments                       ║
║   - Prescriptions: /api/prescriptions                     ║
║   - Webhooks: /api/webhooks                               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
      `);
    });

    // Cleanup expired draft appointments every 5 minutes
    setInterval(async () => {
      try {
        const { default: appointmentService } = await import('./services/appointment.service.js');
        const count = await appointmentService.cleanupExpiredDrafts();
        if (count > 0) {
          console.log(`🧹 Cleaned up ${count} expired draft appointments`);
        }
      } catch (error) {
        console.error('Error in cleanup task:', error);
      }
    }, 5 * 60 * 1000);

  } catch (error) {
    console.error('❌ Error starting server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();

export default app;
