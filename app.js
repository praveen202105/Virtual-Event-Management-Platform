const express = require('express');

const logger = require('./middleware/loggerMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(logger);

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Virtual Event API is healthy',
    uptime: Math.floor(process.uptime()),
  });
});

// Required assignment routes.
app.use('/', authRoutes);
app.use('/', eventRoutes);

// Backward-compatible route aliases.
app.use('/api/auth', authRoutes);
app.use('/api', eventRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
