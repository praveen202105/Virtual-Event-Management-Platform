// In-memory events store
let events = [];

const eventModel = {
  // Find all events
  findAll: async () => events,

  // Find an event by ID
  findById: async (id) => events.find((event) => event.id === id),

  // Create a new event
  create: async (eventData) => {
    const newEvent = {
      id: Date.now().toString(), // unique IDs
      ...eventData,
      participants: [],          // array for registrations
      createdAt: new Date(),
    };
    events.push(newEvent);
    return newEvent;
  },

  // Update an event by ID
  update: async (id, updatedData) => {
    const index = events.findIndex((event) => event.id === id);
    if (index === -1) return null;
    
    events[index] = { 
        ...events[index], 
        ...updatedData, 
        id: events[index].id, 
        createdBy: events[index].createdBy // Preserve important fields
    }; 
    return events[index];
  },

  // Delete an event by ID
  delete: async (id) => {
    const index = events.findIndex((event) => event.id === id);
    if (index === -1) return false;
    
    events.splice(index, 1);
    return true;
  }
};

module.exports = eventModel;
