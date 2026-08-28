const express = require('express');

const {
  createEvent,
  getEvents,
  getEvent,
  updateEvent,
  deleteEvent,
  registerForEvent,
  unregisterFromEvent,
  getRegistrations,
  getParticipants,
  removeParticipant,
} = require('../controllers/eventController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/events')
  .get(getEvents)
  .post(protect, authorizeRoles('organizer'), createEvent);

router.get('/registrations', protect, getRegistrations);

router.route('/events/:id/register')
  .post(protect, registerForEvent)
  .delete(protect, unregisterFromEvent);

router.get(
  '/events/:id/participants',
  protect,
  authorizeRoles('organizer'),
  getParticipants,
);

router.delete(
  '/events/:id/participants/:userId',
  protect,
  authorizeRoles('organizer'),
  removeParticipant,
);

router.route('/events/:id')
  .get(getEvent)
  .put(protect, authorizeRoles('organizer'), updateEvent)
  .delete(protect, authorizeRoles('organizer'), deleteEvent);

module.exports = router;
