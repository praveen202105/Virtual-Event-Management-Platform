const express = require('express');
const { register, login } = require('../controllers/authController');

const router = express.Router();

// Define routes using the controller
router.post('/register', register);
router.post('/login', login);

module.exports = router;
