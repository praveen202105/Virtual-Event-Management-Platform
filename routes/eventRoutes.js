const express = require('express');
const {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  registerForEvent,
} = require('../controllers/eventController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/events -> Public
// POST /api/events -> Private (Organizer)
router.route('/')
  .get(getEvents)
  .post(protect, authorizeRoles('organizer'), createEvent);

// PUT /api/events/:id -> Private (Organizer)
// DELETE /api/events/:id -> Private (Organizer)
router.route('/:id')
  .put(protect, authorizeRoles('organizer'), updateEvent)
  .delete(protect, authorizeRoles('organizer'), deleteEvent);

// POST /api/events/:id/register -> Private (Any logged-in user)
router.post('/:id/register', protect, registerForEvent);

module.exports = router;
