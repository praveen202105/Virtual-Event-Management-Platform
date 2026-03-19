// In-memory user store
const users = [];

// Helper functions to interact with the in-memory array
const userModel = {
  // Find a user by email
  findByEmail: async (email) => {
    return users.find((user) => user.email === email);
  },

  // Find a user by ID
  findById: async (id) => {
    return users.find((user) => user.id === id);
  },

  // Create a new user
  create: async (userData) => {
    const newUser = {
      id: Date.now().toString(), // basic unique ID generator
      ...userData,
      createdAt: new Date(),
    };
    users.push(newUser);
    return newUser;
  },

  // Expose the raw array if needed for debugging
  getAll: async () => users,
};

module.exports = userModel;
