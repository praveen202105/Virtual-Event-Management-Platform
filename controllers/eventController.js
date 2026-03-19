const eventModel = require('../models/eventModel');
const userModel = require('../models/userModel');
const { sendRegistrationEmail } = require('../services/emailService');

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (Organizer only)
const createEvent = async (req, res) => {
  try {
    const { title, description, date, time } = req.body;

    if (!title || !description || !date || !time) {
      return res.status(400).json({ status: 'error', message: 'Please provide title, description, date, and time' });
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
    console.error('Create Event Error:', error);
    res.status(500).json({ status: 'error', message: 'Server error while creating event' });
  }
};

// @desc    Get all events
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res) => {
  try {
    const events = await eventModel.findAll();
    res.status(200).json({
      status: 'success',
      count: events.length,
      data: events,
    });
  } catch (error) {
    console.error('Get Events Error:', error);
    res.status(500).json({ status: 'error', message: 'Server error while fetching events' });
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (Organizer only)
const updateEvent = async (req, res) => {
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
    console.error('Update Event Error:', error);
    res.status(500).json({ status: 'error', message: 'Server error while updating event' });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (Organizer only)
const deleteEvent = async (req, res) => {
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
    console.error('Delete Event Error:', error);
    res.status(500).json({ status: 'error', message: 'Server error while deleting event' });
  }
};

// @desc    Register for an event
// @route   POST /api/events/:id/register
// @access  Private
const registerForEvent = async (req, res) => {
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
    // We update the participants array directly and save it via model update
    const updatedParticipants = [...event.participants, userId];
    const updatedEvent = await eventModel.update(eventId, { participants: updatedParticipants });

    // Fetch user details to send the notification email
    const user = await userModel.findById(userId);
    if (user) {
      // Send email asynchronously (don't wait for it to finish before responding)
      sendRegistrationEmail(user.email, user.name, event.title);
    }

    res.status(200).json({
      status: 'success',
      message: 'Successfully registered for the event',
      data: updatedEvent,
    });
  } catch (error) {
    console.error('Register Event Error:', error);
    res.status(500).json({ status: 'error', message: 'Server error while registering for event' });
  }
};

module.exports = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
  registerForEvent
};
