require('dotenv').config();

const app = require('./app');

const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Virtual Event API listening on port ${PORT}`);
  });
}

module.exports = app;
