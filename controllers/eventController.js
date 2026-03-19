const eventModel = require('../models/eventModel');
const userModel = require('../models/userModel');
const { sendRegistrationEmail } = require('../services/emailService');
const { validateRequiredFields } = require('../utils/validators');

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (Organizer only)
const createEvent = async (req, res, next) => {
  try {
    const { title, description, date, time } = req.body;

    const missingFields = validateRequiredFields(['title', 'description', 'date', 'time'], req.body);
    if (missingFields.length > 0) {
      return res.status(400).json({ status: 'error', message: `Missing fields: ${missingFields.join(', ')}` });
    }

    const newEvent = await eventModel.create({
      title,
      description,
      date,
      time,
      createdBy: req.user.id, // ID from the token
    });

    res.status(201).json({
      status: 'success',
      message: 'Event created successfully',
      data: newEvent,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all events (with pagination & filtering)
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res, next) => {
  try {
    const { date, organizer, page = 1, limit = 10 } = req.query;
    let events = await eventModel.findAll();

    // Filtering by date
    if (date) {
      events = events.filter((event) => event.date === date);
    }

    // Filtering by organizer ID
    if (organizer) {
      events = events.filter((event) => event.createdBy === organizer);
    }

    // Pagination
    const pageObj = parseInt(page);
    const limitObj = parseInt(limit);
    const startIndex = (pageObj - 1) * limitObj;
    const endIndex = pageObj * limitObj;

    const paginatedEvents = events.slice(startIndex, endIndex);

    res.status(200).json({
      status: 'success',
      count: paginatedEvents.length,
      totalCount: events.length,
      page: pageObj,
      totalPages: Math.ceil(events.length / limitObj),
      data: paginatedEvents,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (Organizer only)
const updateEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    
    // Find the event
    const event = await eventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({ status: 'error', message: 'Event not found' });
    }

    // Check if the current user is the owner of the event
    if (event.createdBy !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Not authorized to update this event' });
    }

    // Update event
    const updatedEvent = await eventModel.update(eventId, req.body);
    
    res.status(200).json({
      status: 'success',
      message: 'Event updated successfully',
      data: updatedEvent,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (Organizer only)
const deleteEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    
    // Find the event
    const event = await eventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({ status: 'error', message: 'Event not found' });
    }

    // Check if the current user is the owner of the event
    if (event.createdBy !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'Not authorized to delete this event' });
    }

    // Delete event
    await eventModel.delete(eventId);
    
    res.status(200).json({
      status: 'success',
      message: 'Event deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register for an event
// @route   POST /api/events/:id/register
// @access  Private
const registerForEvent = async (req, res, next) => {
  try {
    const eventId = req.params.id;
    const userId = req.user.id; // user ID from token

    // Find the event
    const event = await eventModel.findById(eventId);
    if (!event) {
      return res.status(404).json({ status: 'error', message: 'Event not found' });
    }

    // Check if user is already registered
    if (event.participants.includes(userId)) {
      return res.status(400).json({ status: 'error', message: 'You are already registered for this event' });
    }

    // Add user to participants
    const updatedParticipants = [...event.participants, userId];
    const updatedEvent = await eventModel.update(eventId, { participants: updatedParticipants });

    // Fetch user details to send the notification email
    const user = await userModel.findById(userId);
    if (user) {
      sendRegistrationEmail(user.email, user.name, event.title);
    }

    res.status(200).json({
      status: 'success',
      message: 'Successfully registered for the event',
      data: updatedEvent,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  registerForEvent
};
