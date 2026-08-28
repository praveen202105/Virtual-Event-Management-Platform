const { randomUUID } = require('node:crypto');

const events = [];

const eventModel = {
  findAll: async () => [...events],

  findById: async (id) => events.find((event) => event.id === id) || null,

  create: async (eventData) => {
    const now = new Date().toISOString();
    const event = {
      id: randomUUID(),
      ...eventData,
      participants: [],
      createdAt: now,
      updatedAt: now,
    };
    events.push(event);
    return event;
  },

  update: async (id, updates) => {
    const index = events.findIndex((event) => event.id === id);
    if (index === -1) return null;

    events[index] = {
      ...events[index],
      ...updates,
      id: events[index].id,
      createdBy: events[index].createdBy,
      participants: events[index].participants,
      createdAt: events[index].createdAt,
      updatedAt: new Date().toISOString(),
    };
    return events[index];
  },

  addParticipant: async (eventId, userId) => {
    const event = events.find((item) => item.id === eventId);
    if (!event) return null;
    if (!event.participants.includes(userId)) {
      event.participants.push(userId);
      event.updatedAt = new Date().toISOString();
    }
    return event;
  },

  removeParticipant: async (eventId, userId) => {
    const event = events.find((item) => item.id === eventId);
    if (!event) return null;
    const index = event.participants.indexOf(userId);
    if (index === -1) return false;
    event.participants.splice(index, 1);
    event.updatedAt = new Date().toISOString();
    return event;
  },

  delete: async (id) => {
    const index = events.findIndex((event) => event.id === id);
    if (index === -1) return null;
    return events.splice(index, 1)[0];
  },

  reset: () => {
    events.splice(0, events.length);
  },
};

module.exports = eventModel;
