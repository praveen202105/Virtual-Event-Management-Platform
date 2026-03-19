require('dotenv').config();
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// Import middlewares
const logger = require('./middleware/loggerMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// Middleware to parse JSON
app.use(express.json());

// Logger Middleware
app.use(logger);
// Import routes
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');

// Basic health-check route
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'Server is up and running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);

// Error Handling Middlewares
// 1) Catch-all for 404 (Route Not Found)
app.use(notFound);
// 2) Global Error Handler (Translates exceptions to JSON responses)
app.use(errorHandler);

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
