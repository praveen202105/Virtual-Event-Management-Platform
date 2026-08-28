const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const malformedJson = err instanceof SyntaxError && err.status === 400 && 'body' in err;
  const statusCode = malformedJson ? 400 : (err.statusCode || 500);
  const message = malformedJson
    ? 'Malformed JSON request body'
    : (statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message);

  res.status(statusCode).json({
    status: 'error',
    message,
  });
};

module.exports = { notFound, errorHandler };
