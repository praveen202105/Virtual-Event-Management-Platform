const logger = (req, res, next) => {
  if (process.env.NODE_ENV === 'test') return next();

  const currentTimestamp = new Date().toISOString();
  console.log(`[${currentTimestamp}] ${req.method} ${req.originalUrl}`);

  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${currentTimestamp}] ${req.method} ${req.originalUrl} - ${res.statusCode} [${duration}ms]`);
  });
  return next();
};

module.exports = logger;
