const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { validateRequiredFields, isValidEmail } = require('../utils/validators');
const { generateToken } = require('../utils/tokenUtils');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // Validate incoming data
    const missingFields = validateRequiredFields(['name', 'email', 'password'], req.body);
    if (missingFields.length > 0) {
      return res.status(400).json({ status: 'error', message: `Missing fields: ${missingFields.join(', ')}` });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ status: 'error', message: 'Invalid email format' });
    }

    // Role should only be 'organizer' or 'attendee'. Default to 'attendee'.
    const userRole = role === 'organizer' ? 'organizer' : 'attendee';

    // Check if user already exists
    const existingUser = await userModel.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ status: 'error', message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user in memory
    const user = await userModel.create({
      name,
      email,
      password: hashedPassword,
      role: userRole,
    });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error); // Pass to global error handler
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate input
    const missingFields = validateRequiredFields(['email', 'password'], req.body);
    if (missingFields.length > 0) {
      return res.status(400).json({ status: 'error', message: `Missing fields: ${missingFields.join(', ')}` });
    }

    // Find the user
    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ status: 'error', message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = generateToken(user.id, user.role);

    res.status(200).json({
      status: 'success',
      message: 'Logged in successfully',
      token,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error); // Pass to global error handler
  }
};

module.exports = {
  register,
  login,
};
