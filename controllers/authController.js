const bcrypt = require('bcryptjs');

const userModel = require('../models/userModel');
const AppError = require('../utils/appError');
const {
  requireBodyObject,
  nonEmptyString,
  normalizeEmail,
  rejectUnknownFields,
} = require('../utils/validators');
const { generateToken } = require('../utils/tokenUtils');

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const register = async (req, res, next) => {
  try {
    requireBodyObject(req.body);
    rejectUnknownFields(req.body, ['name', 'email', 'password', 'role']);

    const name = nonEmptyString(req.body.name, 'name', { max: 100 });
    const email = normalizeEmail(req.body.email);
    const password = nonEmptyString(req.body.password, 'password', { min: 8, max: 128 });
    const role = req.body.role === undefined ? 'attendee' : req.body.role;

    if (!['organizer', 'attendee'].includes(role)) {
      throw new AppError(400, 'role must be either organizer or attendee');
    }

    if (await userModel.findByEmail(email)) {
      throw new AppError(409, 'A user with this email already exists');
    }

    const user = await userModel.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role,
    });

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    requireBodyObject(req.body);
    rejectUnknownFields(req.body, ['email', 'password']);

    const email = normalizeEmail(req.body.email);
    const password = nonEmptyString(req.body.password, 'password', { min: 1, max: 128 });
    const user = await userModel.findByEmail(email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError(401, 'Invalid email or password');
    }

    res.status(200).json({
      status: 'success',
      message: 'Logged in successfully',
      token: generateToken(user.id, user.role),
      data: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, publicUser };
