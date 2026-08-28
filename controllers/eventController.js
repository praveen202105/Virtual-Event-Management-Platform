const eventModel = require('../models/eventModel');
const userModel = require('../models/userModel');
const { publicUser } = require('./authController');
const { sendRegistrationEmail } = require('../services/emailService');
const AppError = require('../utils/appError');
const {
  requireBodyObject,
  nonEmptyString,
  validateDate,
  validateTime,
  validateUuid,
  parsePagination,
  rejectUnknownFields,
} = require('../utils/validators');

const publicEvent = (event) => ({
  id: event.id,
  title: event.title,
  description: event.description,
  date: event.date,
  time: event.time,
  createdBy: event.createdBy,
  participantCount: event.participants.length,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const getEventOrThrow = async (id) => {
  validateUuid(id, 'event id');
  const event = await eventModel.findById(id);
  if (!event) throw new AppError(404, 'Event not found');
  return event;
};

const assertOwner = (event, userId, action) => {
  if (event.createdBy !== userId) {
    throw new AppError(403, `Only the event owner can ${action}`);
  }
};

const eventInput = (body, { partial = false } = {}) => {
  requireBodyObject(body);
  const allowedFields = ['title', 'description', 'date', 'time'];
  rejectUnknownFields(body, allowedFields);

  if (partial && Object.keys(body).length === 0) {
    throw new AppError(400, 'At least one event field is required');
  }

  const output = {};
  for (const field of allowedFields) {
    if (!partial || Object.hasOwn(body, field)) {
      if (field === 'title') output.title = nonEmptyString(body.title, 'title', { max: 200 });
      if (field === 'description') {
        output.description = nonEmptyString(body.description, 'description', { max: 5000 });
      }
      if (field === 'date') output.date = validateDate(body.date);
      if (field === 'time') output.time = validateTime(body.time);
    }
  }
  return output;
};

const createEvent = async (req, res, next) => {
  try {
    const event = await eventModel.create({
      ...eventInput(req.body),
      createdBy: req.user.id,
    });
    res.status(201).json({
      status: 'success',
      message: 'Event created successfully',
      data: publicEvent(event),
    });
  } catch (error) {
    next(error);
  }
};

const getEvents = async (req, res, next) => {
  try {
    const { page, limit } = parsePagination(req.query);
    const allowedQueries = ['page', 'limit', 'date', 'organizer'];
    const unknownQueries = Object.keys(req.query).filter((key) => !allowedQueries.includes(key));
    if (unknownQueries.length > 0) {
      throw new AppError(400, `Unsupported query parameters: ${unknownQueries.join(', ')}`);
    }

    if (req.query.date !== undefined) validateDate(req.query.date, 'date filter');
    if (req.query.organizer !== undefined) validateUuid(req.query.organizer, 'organizer filter');

    let events = await eventModel.findAll();
    if (req.query.date) {
      events = events.filter((event) => event.date === req.query.date);
    }
    if (req.query.organizer) {
      events = events.filter((event) => event.createdBy === req.query.organizer);
    }

    const totalCount = events.length;
    const startIndex = (page - 1) * limit;
    const data = events.slice(startIndex, startIndex + limit).map(publicEvent);

    res.status(200).json({
      status: 'success',
      count: data.length,
      totalCount,
      page,
      limit,
      totalPages: totalCount === 0 ? 0 : Math.ceil(totalCount / limit),
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getEvent = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    res.status(200).json({ status: 'success', data: publicEvent(event) });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    assertOwner(event, req.user.id, 'update this event');
    const updated = await eventModel.update(event.id, eventInput(req.body, { partial: true }));
    res.status(200).json({
      status: 'success',
      message: 'Event updated successfully',
      data: publicEvent(updated),
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    assertOwner(event, req.user.id, 'delete this event');
    const deleted = await eventModel.delete(event.id);
    res.status(200).json({
      status: 'success',
      message: 'Event deleted successfully',
      data: publicEvent(deleted),
    });
  } catch (error) {
    next(error);
  }
};

const registerForEvent = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    if (event.participants.includes(req.user.id)) {
      throw new AppError(409, 'You are already registered for this event');
    }

    const user = await userModel.findById(req.user.id);
    await eventModel.addParticipant(event.id, user.id);
    const notification = await sendRegistrationEmail(user.email, user.name, event.title);

    res.status(200).json({
      status: 'success',
      message: 'Successfully registered for the event',
      data: publicEvent(event),
      notification,
    });
  } catch (error) {
    next(error);
  }
};

const unregisterFromEvent = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    if (!(await eventModel.removeParticipant(event.id, req.user.id))) {
      throw new AppError(404, 'You are not registered for this event');
    }
    res.status(200).json({
      status: 'success',
      message: 'Event registration removed successfully',
      data: publicEvent(event),
    });
  } catch (error) {
    next(error);
  }
};

const getRegistrations = async (req, res, next) => {
  try {
    const events = (await eventModel.findAll())
      .filter((event) => event.participants.includes(req.user.id))
      .map(publicEvent);
    res.status(200).json({
      status: 'success',
      count: events.length,
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

const getParticipants = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    assertOwner(event, req.user.id, 'view participants');
    const participants = (await userModel.findManyByIds(event.participants)).map(publicUser);
    res.status(200).json({
      status: 'success',
      count: participants.length,
      data: participants,
    });
  } catch (error) {
    next(error);
  }
};

const removeParticipant = async (req, res, next) => {
  try {
    const event = await getEventOrThrow(req.params.id);
    assertOwner(event, req.user.id, 'remove participants');
    validateUuid(req.params.userId, 'participant id');

    if (!(await eventModel.removeParticipant(event.id, req.params.userId))) {
      throw new AppError(404, 'Participant registration not found');
    }
    res.status(200).json({
      status: 'success',
      message: 'Participant removed successfully',
      data: publicEvent(event),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
  publicEvent,
};
