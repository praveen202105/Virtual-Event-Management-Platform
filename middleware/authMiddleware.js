const userModel = require('../models/userModel');
const { verifyToken } = require('../utils/tokenUtils');

const protect = async (req, res, next) => {
  try {
    const authorization = req.get('authorization');
    if (!authorization) {
      return res.status(401).json({ status: 'error', message: 'Bearer token is required' });
    }

    const match = authorization.match(/^Bearer\s+([^\s]+)$/i);
    if (!match) {
      return res.status(401).json({ status: 'error', message: 'Authorization must use Bearer token format' });
    }

    const decoded = verifyToken(match[1]);
    const user = await userModel.findById(decoded.sub || decoded.id);
    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Token user no longer exists' });
    }

    req.user = { id: user.id, role: user.role };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ status: 'error', message: 'Token has expired' });
    }
    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({ status: 'error', message: 'Token is invalid' });
    }
    return next(error);
  }
};

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      status: 'error',
      message: `This action requires one of these roles: ${roles.join(', ')}`,
    });
  }
  return next();
};

module.exports = { protect, authorizeRoles };
