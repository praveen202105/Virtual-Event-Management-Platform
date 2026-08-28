const assert = require('node:assert/strict');
const { beforeEach, describe, test } = require('node:test');

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../app');
const eventModel = require('../models/eventModel');
const userModel = require('../models/userModel');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const register = async ({
  name = 'Test User',
  email = 'user@example.com',
  password = 'SecurePass123!',
  role = 'attendee',
  path = '/register',
} = {}) => request(app).post(path).send({ name, email, password, role });

const login = async ({
  email = 'user@example.com',
  password = 'SecurePass123!',
  path = '/login',
} = {}) => request(app).post(path).send({ email, password });

const createUserAndToken = async ({ name, email, role = 'attendee' }) => {
  const registration = await register({ name, email, role });
  assert.equal(registration.status, 201);
  const authenticated = await login({ email });
  assert.equal(authenticated.status, 200);
  return {
    user: registration.body.data,
    token: authenticated.body.token,
  };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const eventPayload = (overrides = {}) => ({
  title: 'Node.js Community Summit',
  description: 'A practical virtual event for backend engineers.',
  date: '2030-10-15',
  time: '18:30',
  ...overrides,
});

const createEvent = async (token, payload = eventPayload(), path = '/events') => (
  request(app).post(path).set(auth(token)).send(payload)
);

beforeEach(() => {
  userModel.reset();
  eventModel.reset();
});

describe('authentication', () => {
  test('registers normalized users, hashes passwords, and issues expiring JWTs', async () => {
    const registration = await register({
      name: '  Event Owner  ',
      email: '  OWNER@Example.COM ',
      role: 'organizer',
    });

    assert.equal(registration.status, 201);
    assert.match(registration.body.data.id, UUID_PATTERN);
    assert.equal(registration.body.data.name, 'Event Owner');
    assert.equal(registration.body.data.email, 'owner@example.com');
    assert.equal(registration.body.data.role, 'organizer');
    assert.equal(registration.body.data.password, undefined);

    const stored = await userModel.findByEmail('owner@example.com');
    assert.notEqual(stored.password, 'SecurePass123!');
    assert.equal(await bcrypt.compare('SecurePass123!', stored.password), true);

    const authenticated = await login({ email: 'OWNER@example.com' });
    assert.equal(authenticated.status, 200);
    const decoded = jwt.verify(authenticated.body.token, process.env.JWT_SECRET);
    assert.equal(decoded.sub, registration.body.data.id);
    assert.equal(decoded.role, 'organizer');
    assert.ok(decoded.exp > decoded.iat);
  });

  test('supports /api/auth aliases and rejects duplicates and invalid credentials', async () => {
    const first = await register({ email: 'alias@example.com', path: '/api/auth/register' });
    assert.equal(first.status, 201);

    const duplicate = await register({ email: 'ALIAS@example.com' });
    assert.equal(duplicate.status, 409);

    const badPassword = await login({ email: 'alias@example.com', password: 'wrong-password' });
    assert.equal(badPassword.status, 401);

    const aliasLogin = await login({ email: 'alias@example.com', path: '/api/auth/login' });
    assert.equal(aliasLogin.status, 200);
    assert.ok(aliasLogin.body.token);
  });

  test('validates authentication payloads and roles', async () => {
    const missing = await request(app).post('/register').send({ email: 'valid@example.com' });
    assert.equal(missing.status, 400);

    const badEmail = await register({ email: 'not-an-email' });
    assert.equal(badEmail.status, 400);

    const shortPassword = await register({ email: 'short@example.com', password: 'short' });
    assert.equal(shortPassword.status, 400);

    const badRole = await register({ email: 'role@example.com', role: 'admin' });
    assert.equal(badRole.status, 400);

    const unknownField = await request(app).post('/login').send({
      email: 'nobody@example.com',
      password: 'SecurePass123!',
      admin: true,
    });
    assert.equal(unknownField.status, 400);
  });
});

describe('event management', () => {
  test('enforces authentication and organizer roles', async () => {
    const noToken = await request(app).post('/events').send(eventPayload());
    assert.equal(noToken.status, 401);

    const invalidToken = await request(app)
      .post('/events')
      .set(auth('invalid-token'))
      .send(eventPayload());
    assert.equal(invalidToken.status, 401);

    const attendee = await createUserAndToken({
      name: 'Attendee',
      email: 'attendee@example.com',
    });
    const forbidden = await createEvent(attendee.token);
    assert.equal(forbidden.status, 403);
  });

  test('supports organizer-owned CRUD without exposing participant identities', async () => {
    const owner = await createUserAndToken({
      name: 'Owner',
      email: 'owner@example.com',
      role: 'organizer',
    });
    const other = await createUserAndToken({
      name: 'Other Owner',
      email: 'other@example.com',
      role: 'organizer',
    });

    const created = await createEvent(owner.token);
    assert.equal(created.status, 201);
    assert.match(created.body.data.id, UUID_PATTERN);
    assert.equal(created.body.data.participantCount, 0);
    assert.equal(created.body.data.participants, undefined);

    const fetched = await request(app).get(`/events/${created.body.data.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.data.title, eventPayload().title);
    assert.equal(fetched.body.data.participants, undefined);

    const forbidden = await request(app)
      .put(`/events/${created.body.data.id}`)
      .set(auth(other.token))
      .send({ title: 'Hijacked' });
    assert.equal(forbidden.status, 403);

    const protectedField = await request(app)
      .put(`/events/${created.body.data.id}`)
      .set(auth(owner.token))
      .send({ participants: [other.user.id] });
    assert.equal(protectedField.status, 400);

    const updated = await request(app)
      .put(`/events/${created.body.data.id}`)
      .set(auth(owner.token))
      .send({ title: 'Updated Summit', time: '19:00' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.title, 'Updated Summit');
    assert.equal(updated.body.data.description, eventPayload().description);

    const deleted = await request(app)
      .delete(`/events/${created.body.data.id}`)
      .set(auth(owner.token));
    assert.equal(deleted.status, 200);

    const missing = await request(app).get(`/events/${created.body.data.id}`);
    assert.equal(missing.status, 404);
  });

  test('validates event input, IDs, filters, and pagination', async () => {
    const owner = await createUserAndToken({
      name: 'Owner',
      email: 'owner@example.com',
      role: 'organizer',
    });

    assert.equal((await createEvent(owner.token, eventPayload({ date: '2030-02-30' }))).status, 400);
    assert.equal((await createEvent(owner.token, eventPayload({ time: '25:00' }))).status, 400);
    assert.equal((await createEvent(owner.token, eventPayload({ title: '  ' }))).status, 400);
    assert.equal((await request(app).get('/events/not-a-uuid')).status, 400);
    assert.equal((await request(app).get('/events?page=0')).status, 400);
    assert.equal((await request(app).get('/events?limit=101')).status, 400);
    assert.equal((await request(app).get('/events?date=bad-date')).status, 400);
    assert.equal((await request(app).get('/events?sort=title')).status, 400);

    const missingId = '00000000-0000-4000-8000-000000000000';
    assert.equal((await request(app).get(`/events/${missingId}`)).status, 404);
  });

  test('filters and paginates public event listings through both route families', async () => {
    const owner = await createUserAndToken({
      name: 'Owner',
      email: 'owner@example.com',
      role: 'organizer',
    });
    await createEvent(owner.token, eventPayload({ title: 'First', date: '2030-10-15' }));
    await createEvent(owner.token, eventPayload({ title: 'Second', date: '2030-10-15' }));
    await createEvent(owner.token, eventPayload({ title: 'Third', date: '2030-10-16' }), '/api/events');

    const page = await request(app).get('/events?date=2030-10-15&page=2&limit=1');
    assert.equal(page.status, 200);
    assert.equal(page.body.totalCount, 2);
    assert.equal(page.body.totalPages, 2);
    assert.equal(page.body.data[0].title, 'Second');

    const alias = await request(app).get(`/api/events?organizer=${owner.user.id}`);
    assert.equal(alias.status, 200);
    assert.equal(alias.body.totalCount, 3);
  });
});

describe('participant management', () => {
  test('registers, previews email, lists registrations, and unregisters', async () => {
    const owner = await createUserAndToken({
      name: 'Owner',
      email: 'owner@example.com',
      role: 'organizer',
    });
    const attendee = await createUserAndToken({
      name: 'Attendee',
      email: 'attendee@example.com',
    });
    const created = await createEvent(owner.token);
    const eventId = created.body.data.id;

    const registered = await request(app)
      .post(`/events/${eventId}/register`)
      .set(auth(attendee.token));
    assert.equal(registered.status, 200);
    assert.equal(registered.body.data.participantCount, 1);
    assert.equal(registered.body.notification.sent, true);
    assert.equal(registered.body.notification.preview, true);
    assert.ok(registered.body.notification.messageId);

    const duplicate = await request(app)
      .post(`/events/${eventId}/register`)
      .set(auth(attendee.token));
    assert.equal(duplicate.status, 409);

    const registrations = await request(app)
      .get('/api/registrations')
      .set(auth(attendee.token));
    assert.equal(registrations.status, 200);
    assert.equal(registrations.body.count, 1);

    const publicEventResponse = await request(app).get(`/events/${eventId}`);
    assert.equal(publicEventResponse.body.data.participantCount, 1);
    assert.equal(publicEventResponse.body.data.participants, undefined);

    const participants = await request(app)
      .get(`/events/${eventId}/participants`)
      .set(auth(owner.token));
    assert.equal(participants.status, 200);
    assert.equal(participants.body.data[0].email, 'attendee@example.com');
    assert.equal(participants.body.data[0].password, undefined);

    const attendeeCannotList = await request(app)
      .get(`/events/${eventId}/participants`)
      .set(auth(attendee.token));
    assert.equal(attendeeCannotList.status, 403);

    const unregistered = await request(app)
      .delete(`/events/${eventId}/register`)
      .set(auth(attendee.token));
    assert.equal(unregistered.status, 200);
    assert.equal(unregistered.body.data.participantCount, 0);

    const repeat = await request(app)
      .delete(`/events/${eventId}/register`)
      .set(auth(attendee.token));
    assert.equal(repeat.status, 404);
  });

  test('lets only the owning organizer remove participants', async () => {
    const owner = await createUserAndToken({
      name: 'Owner',
      email: 'owner@example.com',
      role: 'organizer',
    });
    const otherOwner = await createUserAndToken({
      name: 'Other',
      email: 'other@example.com',
      role: 'organizer',
    });
    const attendee = await createUserAndToken({
      name: 'Attendee',
      email: 'attendee@example.com',
    });
    const created = await createEvent(owner.token);
    const eventId = created.body.data.id;
    await request(app).post(`/events/${eventId}/register`).set(auth(attendee.token));

    const forbidden = await request(app)
      .delete(`/events/${eventId}/participants/${attendee.user.id}`)
      .set(auth(otherOwner.token));
    assert.equal(forbidden.status, 403);

    const removed = await request(app)
      .delete(`/api/events/${eventId}/participants/${attendee.user.id}`)
      .set(auth(owner.token));
    assert.equal(removed.status, 200);
    assert.equal(removed.body.data.participantCount, 0);
  });
});

describe('application errors', () => {
  test('returns JSON errors for malformed JSON and unknown routes', async () => {
    const malformed = await request(app)
      .post('/register')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.status, 'error');
    assert.equal(malformed.body.message, 'Malformed JSON request body');

    const missingRoute = await request(app).get('/does-not-exist');
    assert.equal(missingRoute.status, 404);
    assert.equal(missingRoute.body.status, 'error');
  });

  test('reports health without authentication', async () => {
    const response = await request(app).get('/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'success');
  });
});
