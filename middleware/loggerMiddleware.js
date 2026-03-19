// A simple logger middleware
const logger = (req, res, next) => {
  const currentTimestamp = new Date().toISOString();
  console.log(`[${currentTimestamp}] ${req.method} ${req.originalUrl}`);
  
  // Also log response time
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${currentTimestamp}] ${req.method} ${req.originalUrl} - ${res.statusCode} [${duration}ms]`);
  });

  next();
};

module.exports = logger;
