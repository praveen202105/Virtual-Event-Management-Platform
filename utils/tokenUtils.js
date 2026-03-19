const jwt = require('jsonwebtoken');

// Encapsulate token generation logic
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '1d', // tokens expire in 1 day
  });
};

module.exports = {
  generateToken,
};
