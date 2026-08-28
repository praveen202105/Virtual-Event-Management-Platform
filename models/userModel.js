const { randomUUID } = require('node:crypto');

const users = [];

const userModel = {
  findByEmail: async (email) => users.find((user) => user.email === email) || null,

  findById: async (id) => users.find((user) => user.id === id) || null,

  create: async (userData) => {
    const newUser = {
      id: randomUUID(),
      ...userData,
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    return newUser;
  },

  findManyByIds: async (ids) => {
    const wanted = new Set(ids);
    return users.filter((user) => wanted.has(user.id));
  },

  reset: () => {
    users.splice(0, users.length);
  },
};

module.exports = userModel;
