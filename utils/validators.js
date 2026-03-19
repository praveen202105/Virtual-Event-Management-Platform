// A simple reusable utility for input validation
const validateRequiredFields = (fields, body) => {
  const missingFields = [];
  fields.forEach(field => {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      missingFields.push(field);
    }
  });
  return missingFields;
};

// Basic email format validation
const isValidEmail = (email) => {
  const re = /^\S+@\S+\.\S+$/;
  return re.test(email);
};

module.exports = {
  validateRequiredFields,
  isValidEmail,
};
