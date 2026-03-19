const jwt = require('jsonwebtoken');

// Middleware to protect routes and verify JWT
const protect = (req, res, next) => {
  let token;

  // Check if auth header is present and starts with 'Bearer'
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Extract token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify the token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach the decoded user data (id, role) to the request object
      req.user = decoded;

      // Proceed to the next middleware or route handler
      return next();
    } catch (error) {
      console.error('Auth Middleware Error:', error);
      return res.status(401).json({ status: 'error', message: 'Not authorized, token failed' });
    }
  }

  // If no token was found
  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Not authorized, no token provided' });
  }
};

// Middleware to restrict access to specific roles
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        status: 'error', 
        message: 'Not authorized to access this resource, an organizer role is required' 
      });
    }
    next();
  };
};

module.exports = { protect, authorizeRoles };
