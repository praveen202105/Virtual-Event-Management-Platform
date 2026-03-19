# Virtual Event Management Backend

A comprehensive REST API built with Express and Node.js for managing virtual events. The system tracks users, issues authentication tokens, provides CRUD features for multiple events, and fires off email notifications upon successful registrations. 

Data is stored entirely in memory (no external database required).

## Features

* **User Authentication**: Register & Login using hashed passwords (`bcrypt`) and stateless tokens (`jsonwebtoken`).
* **Roles System**: Differentiates between `organizer` (who can create and edit events) and normal attendees.
* **Event Management**: Create, Read, Update, and Delete endpoints configured with authorization checks.
* **Participant Registration**: Fast registration endpoints enforcing one-registration per user policy.
* **Asynchronous Email Service**: Utilizes `nodemailer` to dispatch confirmation emails on event signup dynamically.
* **Bonus - Pagination & Filters**: The Get Events endpoint offers `?page=x&limit=y` and filters like `?date=YYYY-MM-DD` out of the box.
* **Central Error Handling**: All unknown paths and try/catch exceptions feed into a global `errorMiddleware` processor for clean 500s or 404s.

## Installation

1. Clone or download this project.
2. Ensure you have Node.js installed on your machine.
3. Open a terminal in the project directory and run:
   ```bash
   npm install
   ```
4. Configure `.env`:
   ```env
   PORT=3000
   JWT_SECRET=super_secret_jwt_key
   EMAIL_USER=your_email@example.com
   EMAIL_PASS=your_email_password
   ```

## Running the Server

Start the project by executing:
```bash
npm start
```

## API Endpoints

### 1. Authentication (`/api/auth`)
- **POST /register**: Needs `name`, `email`, `password`, `role` ("organizer" or "attendee")
- **POST /login**: Needs `email`, `password`.

### 2. Events (`/api/events`)
- **GET /**: Fetch events. Query params: `page`, `limit`, `date`, `organizer`.
- **POST /**: Create event (Organizer only).
- **PUT /:id**: Update event (Organizer only).
- **DELETE /:id**: Delete event (Organizer only).
- **POST /:id/register**: Register to attend the event (Any user).

_Note: All event endpoints except GET require a Bearer token._
