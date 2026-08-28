# Virtual Event Management Platform API

A secure REST API for user authentication, event scheduling, attendee registration, and participant management. It is built with Node.js, Express, `bcryptjs`, JWT, and Nodemailer.

Repository: [github.com/praveen202105/Virtual-Event-Management-Platform](https://github.com/praveen202105/Virtual-Event-Management-Platform)

## Highlights

- UUID identifiers for users and events
- Normalized email addresses and bcrypt-compatible password hashing
- Expiring JWT bearer tokens
- `organizer` and `attendee` role enforcement
- Organizer ownership checks on event changes and participant data
- Duplicate-registration protection
- Validated event dates, times, update fields, filters, and pagination
- Public participant counts without exposing participant identities
- Awaited Nodemailer JSON previews without external SMTP credentials
- Automated integration coverage with Node's test runner and Supertest
- Both assignment routes and backward-compatible `/api/*` aliases

## Requirements

- Node.js 20 or newer
- npm

## Setup

```bash
git clone https://github.com/praveen202105/Virtual-Event-Management-Platform.git
cd Virtual-Event-Management-Platform
npm ci
cp .env.example .env
```

Set a long, random `JWT_SECRET` in `.env`, then start the server:

```bash
npm start
```

The local API listens on `http://localhost:3000` unless `PORT` is set.

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `PORT` | No | `3000` | HTTP listener port |
| `NODE_ENV` | No | development | Runtime environment |
| `JWT_SECRET` | Yes in production | development-only fallback locally | JWT signing secret |
| `JWT_EXPIRES_IN` | No | `1d` | JWT lifetime accepted by `jsonwebtoken` |

No SMTP variables are needed because email is intentionally preview-only.

## Data schemas

### User registration

```json
{
  "name": "Asha Singh",
  "email": "asha@example.com",
  "password": "SecurePass123!",
  "role": "attendee"
}
```

`role` may be `attendee` or `organizer` and defaults to `attendee`. Passwords must contain 8–128 non-whitespace-trimmed characters. Password hashes are never returned by the API.

### Event

```json
{
  "title": "Node.js Community Summit",
  "description": "A practical virtual event for backend engineers.",
  "date": "2030-10-15",
  "time": "18:30"
}
```

Dates use `YYYY-MM-DD` and times use 24-hour `HH:mm`. A public event includes `createdBy`, timestamps, and `participantCount`; its internal participant ID list is never included.

## Endpoints

Every endpoint has two equivalent route forms.

| Method | Assignment route | Compatibility alias | Access | Description |
|---|---|---|---|---|
| `GET` | `/health` | `/health` | Public | Service health |
| `POST` | `/register` | `/api/auth/register` | Public | Create a user |
| `POST` | `/login` | `/api/auth/login` | Public | Receive a JWT |
| `GET` | `/events` | `/api/events` | Public | List/filter events |
| `GET` | `/events/:id` | `/api/events/:id` | Public | Read one event |
| `POST` | `/events` | `/api/events` | Organizer | Create an event |
| `PUT` | `/events/:id` | `/api/events/:id` | Owning organizer | Update allowed event fields |
| `DELETE` | `/events/:id` | `/api/events/:id` | Owning organizer | Delete an event |
| `POST` | `/events/:id/register` | `/api/events/:id/register` | Authenticated | Register current user |
| `DELETE` | `/events/:id/register` | `/api/events/:id/register` | Authenticated | Unregister current user |
| `GET` | `/registrations` | `/api/registrations` | Authenticated | List current user's registrations |
| `GET` | `/events/:id/participants` | `/api/events/:id/participants` | Owning organizer | List participant profiles |
| `DELETE` | `/events/:id/participants/:userId` | `/api/events/:id/participants/:userId` | Owning organizer | Remove a participant |

### Event list query parameters

| Parameter | Format | Default |
|---|---|---|
| `date` | valid `YYYY-MM-DD` | all dates |
| `organizer` | organizer UUID | all organizers |
| `page` | positive integer | `1` |
| `limit` | integer from 1 to 100 | `10` |

The list response includes `count`, `totalCount`, `page`, `limit`, and `totalPages`.

## Example workflow

Register and log in as an organizer:

```bash
curl -sS -X POST http://localhost:3000/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Event Owner","email":"owner@example.com","password":"SecurePass123!","role":"organizer"}'

curl -sS -X POST http://localhost:3000/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"owner@example.com","password":"SecurePass123!"}'
```

Use the returned token to create an event:

```bash
curl -sS -X POST http://localhost:3000/events \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -d '{"title":"Node.js Summit","description":"Backend talks and workshops","date":"2030-10-15","time":"18:30"}'
```

Register an authenticated user and inspect their registrations:

```bash
curl -sS -X POST http://localhost:3000/events/EVENT_UUID/register \
  -H 'Authorization: Bearer USER_TOKEN'

curl -sS http://localhost:3000/registrations \
  -H 'Authorization: Bearer USER_TOKEN'
```

## Responses and status codes

Successful responses use `{"status":"success", ...}`. Errors consistently use:

```json
{
  "status": "error",
  "message": "Human-readable explanation"
}
```

| Code | Meaning |
|---:|---|
| `200` | Successful read, update, deletion, registration, or login |
| `201` | User or event created |
| `400` | Malformed JSON, invalid field, ID, filter, date, time, or pagination |
| `401` | Missing, invalid, or expired bearer token; invalid login |
| `403` | Role or ownership check failed |
| `404` | Route, event, or registration not found |
| `409` | Email or event registration already exists |

## Email behavior

Event registration awaits Nodemailer's JSON transport and returns a receipt such as:

```json
{
  "sent": true,
  "preview": true,
  "messageId": "generated-message-id"
}
```

This confirms that the message was generated in memory. No email leaves the application and no external SMTP server is contacted.

## Testing and verification

```bash
npm test
npm run check
npm audit --omit=dev
```

The Supertest suite covers authentication, hashing, tokens, roles, ownership, CRUD, pagination/filtering, both route families, registration lifecycle, participant privacy/management, preview email receipts, malformed requests, and unknown routes.

## Important in-memory limitation

Users, events, and registrations live only in the Node.js process. All data resets when the app restarts, redeploys, or scales to another replica. This project intentionally uses one Railway replica and is suitable for demonstration and assignment evaluation, not durable production storage.

## Deployment

The verified Railway API URL will be added here after deployment.
