const jwt = require('jsonwebtoken');
const AppError = require('./appError');

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    throw new AppError(500, 'JWT_SECRET is not configured');
  }
  return 'development-only-secret-change-me';
};

const generateToken = (id, role) => jwt.sign(
  { role },
  getJwtSecret(),
  {
    subject: id,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    issuer: 'virtual-event-management-platform',
    algorithm: 'HS256',
  },
);

const verifyToken = (token) => jwt.verify(token, getJwtSecret(), {
  issuer: 'virtual-event-management-platform',
  algorithms: ['HS256'],
});

module.exports = { generateToken, verifyToken };
