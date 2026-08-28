const AppError = require('./appError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isPlainObject = (value) => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const requireBodyObject = (body) => {
  if (!isPlainObject(body)) {
    throw new AppError(400, 'Request body must be a JSON object');
  }
};

const nonEmptyString = (value, field, { min = 1, max = 5000 } = {}) => {
  if (typeof value !== 'string') {
    throw new AppError(400, `${field} must be a string`);
  }

  const normalized = value.trim();
  if (normalized.length < min || normalized.length > max) {
    const requirement = min > 1
      ? `between ${min} and ${max} characters`
      : `between 1 and ${max} characters`;
    throw new AppError(400, `${field} must be ${requirement}`);
  }

  return normalized;
};

const normalizeEmail = (value) => {
  if (typeof value !== 'string') {
    throw new AppError(400, 'email must be a string');
  }

  const email = value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    throw new AppError(400, 'email must be a valid email address');
  }

  return email;
};

const validateDate = (value, field = 'date') => {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    throw new AppError(400, `${field} must use YYYY-MM-DD format`);
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() !== month - 1
    || parsed.getUTCDate() !== day
  ) {
    throw new AppError(400, `${field} must be a valid calendar date`);
  }

  return value;
};

const validateTime = (value, field = 'time') => {
  if (typeof value !== 'string' || !TIME_PATTERN.test(value)) {
    throw new AppError(400, `${field} must use 24-hour HH:mm format`);
  }
  return value;
};

const validateUuid = (value, field = 'id') => {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new AppError(400, `${field} must be a valid UUID`);
  }
  return value;
};

const parsePagination = (query) => {
  const pageValue = query.page === undefined ? '1' : String(query.page);
  const limitValue = query.limit === undefined ? '10' : String(query.limit);

  if (!/^\d+$/.test(pageValue) || !/^\d+$/.test(limitValue)) {
    throw new AppError(400, 'page and limit must be positive integers');
  }

  const page = Number(pageValue);
  const limit = Number(limitValue);
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new AppError(400, 'page must be a positive integer');
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(400, 'limit must be an integer between 1 and 100');
  }

  return { page, limit };
};

const rejectUnknownFields = (body, allowedFields) => {
  const unknown = Object.keys(body).filter((field) => !allowedFields.includes(field));
  if (unknown.length > 0) {
    throw new AppError(400, `Unsupported fields: ${unknown.join(', ')}`);
  }
};

module.exports = {
  isPlainObject,
  requireBodyObject,
  nonEmptyString,
  normalizeEmail,
  validateDate,
  validateTime,
  validateUuid,
  parsePagination,
  rejectUnknownFields,
};
