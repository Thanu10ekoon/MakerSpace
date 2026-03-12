# MakerSpace

A full-stack web application for a collaborative maker community. Members can book the physical MakerSpace key, create and showcase projects, collaborate with others, and engage through likes and comments.

## Tech Stack

- **Frontend:** React 18 + Vite
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Email:** Brevo (Sendinblue) for transactional emails
- **Auth:** JWT + bcrypt

## Features

- User authentication (signup, login, email verification)
- Login via email or phone number
- MakerSpace key booking with overlap prevention
- Project creation with photo upload
- Collaborator invitations via email (accept/reject flow)
- Project likes and comments
- User search for collaboration
- Responsive, modern UI

## Prerequisites

- **Node.js** 18 or later
- **PostgreSQL** 13 or later
- **Brevo (Sendinblue) account** for email sending

## Project Structure

```
├── README.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── uploads/                  # Project photo uploads (auto-created)
│   └── src/
│       ├── index.js              # Express server entry point
│       ├── config/
│       │   └── db.js             # PostgreSQL connection pool
│       ├── middleware/
│       │   ├── auth.js           # JWT authentication middleware
│       │   └── validate.js       # Express-validator middleware
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── bookingController.js
│       │   ├── projectController.js
│       │   └── userController.js
│       ├── services/
│       │   └── emailService.js   # Brevo email integration
│       ├── routes/
│       │   ├── auth.js
│       │   ├── bookings.js
│       │   ├── projects.js
│       │   ├── users.js
│       │   └── invitations.js
│       └── db/
│           └── schema.sql        # Database schema
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/
        │   └── index.js          # Axios API client with interceptors
        ├── context/
        │   └── AuthContext.jsx    # Authentication context provider
        ├── pages/
        │   ├── Home.jsx
        │   ├── About.jsx
        │   ├── Projects.jsx
        │   ├── ProjectDetail.jsx
        │   ├── Members.jsx       # Authenticated dashboard
        │   ├── Login.jsx
        │   ├── Signup.jsx
        │   ├── VerifyEmail.jsx
        │   └── InvitationPage.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── BookingForm.jsx
        │   ├── BookingList.jsx
        │   ├── ProjectCard.jsx
        │   ├── ProjectForm.jsx
        │   ├── CommentSection.jsx
        │   ├── LikeButton.jsx
        │   └── CollaboratorSearch.jsx
        └── styles/
            └── index.css
```

## Setup Instructions

### 1. PostgreSQL Database

Create the database:

```bash
createdb makerspace
```

Or via `psql`:

```sql
CREATE DATABASE makerspace;
```

Run the schema migration:

```bash
psql -d makerspace -f backend/src/db/schema.sql
```

> **Note:** The schema uses the `btree_gist` extension for booking overlap prevention. This extension is included in the standard PostgreSQL distribution and is enabled automatically by the schema script.

### 2. Brevo (Sendinblue) Setup

1. Create a free account at [brevo.com](https://www.brevo.com)
2. Navigate to **SMTP & API → API Keys**
3. Create a new API key
4. Copy the API key into your backend `.env` file as `BREVO_API_KEY`
5. Set `BREVO_SENDER_EMAIL` to a verified sender address in your Brevo account

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your actual values, then:

```bash
npm install
npm run dev
```

The backend runs at `http://localhost:5000`.

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` and proxies `/api` and `/uploads` requests to the backend.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:password@localhost:5432/makerspace` |
| `JWT_SECRET` | Secret key for JWT token signing | `your-secure-random-string-at-least-32-chars` |
| `BREVO_API_KEY` | Brevo transactional email API key | `xkeysib-...` |
| `BREVO_SENDER_EMAIL` | Verified sender email address | `noreply@makerspace.com` |
| `BREVO_SENDER_NAME` | Sender display name | `MakerSpace` |
| `FRONTEND_URL` | Frontend URL (for email links) | `http://localhost:5173` |

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register new user |
| POST | `/api/auth/login` | No | Login (email or phone + password) |
| GET | `/api/auth/verify-email/:token` | No | Verify email address |
| GET | `/api/auth/me` | Yes | Get current user profile |

### Bookings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/bookings` | No | List upcoming bookings |
| GET | `/api/bookings/current` | No | Get current active booking |
| POST | `/api/bookings` | Yes | Create a booking |
| DELETE | `/api/bookings/:id` | Yes | Cancel own booking |

### Projects

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/projects` | Optional | List all projects |
| GET | `/api/projects/my` | Yes | List current user's projects |
| GET | `/api/projects/:id` | Optional | Get project details |
| POST | `/api/projects` | Yes | Create project (multipart/form-data) |
| PUT | `/api/projects/:id` | Yes | Update own project |
| DELETE | `/api/projects/:id` | Yes | Delete own project |
| POST | `/api/projects/:id/like` | Yes | Like a project |
| DELETE | `/api/projects/:id/like` | Yes | Unlike a project |
| GET | `/api/projects/:id/comments` | No | Get project comments |
| POST | `/api/projects/:id/comments` | Yes | Add a comment |

### Users

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users/search?q=...` | Yes | Search users for collaboration |

### Invitations

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/invitations/:token` | No | Get invitation details |
| POST | `/api/invitations/:token` | No | Accept or reject invitation |

## Example API Usage

### Signup

```
POST /api/auth/signup
Content-Type: application/json

{
  "email": "john@example.com",
  "mobile_phone": "+1234567890",
  "registration_number": "EG/2024/0001",
  "first_name": "John",
  "last_name": "Doe",
  "department": "Computer Science",
  "password": "securepassword123"
}

→ 201 { "message": "Account created. Please check your email to verify your account." }
```

### Login

```
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "john@example.com",
  "password": "securepassword123"
}

→ 200 {
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "email": "john@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "registration_number": "EG/2024/0001",
    "department": "Computer Science"
  }
}
```

### Create Booking

```
POST /api/bookings
Authorization: Bearer <token>
Content-Type: application/json

{
  "start_time": "2026-03-15T10:00:00.000Z",
  "end_time": "2026-03-15T14:00:00.000Z"
}

→ 201 {
  "id": 1,
  "start_time": "2026-03-15T10:00:00.000Z",
  "end_time": "2026-03-15T14:00:00.000Z",
  "created_at": "2026-03-12T08:30:00.000Z"
}
```

### Create Project

```
POST /api/projects
Authorization: Bearer <token>
Content-Type: multipart/form-data

title: "Smart Plant Monitor"
abstract_description: "An IoT device that monitors soil moisture and light levels."
detailed_description: "Full description here..."
github_url: "https://github.com/user/project"
youtube_url: ""
photo: <file>
collaborator_ids: "[2, 3]"

→ 201 { "id": 1, "title": "Smart Plant Monitor", ... }
```

## Assumptions

1. **Registration number format:** Strictly validated as `EG/20XX/XXXX` where X is a digit.
2. **Email verification:** Required before login. Verification links expire after 24 hours.
3. **Booking overlap:** Enforced at both application level and database level using PostgreSQL's `EXCLUDE` constraint with `btree_gist`.
4. **Collaborator flow:** Invitations are sent via email. Only accepted invitations result in collaborator status. The project creator is always automatically added as a collaborator.
5. **Project photos:** Uploaded images are stored in `backend/uploads/` and served as static files. Max file size is 5MB. Accepted formats: JPEG, PNG, GIF, WebP.
6. **Session management:** Uses JWT with 7-day expiration stored in `localStorage`.
7. **Login methods:** Users can log in with either email or phone number, both using the same password.
8. **Abstract description:** Limited to 300 characters, enforced on both frontend and backend.
9. **Password security:** Passwords are hashed with bcrypt (12 rounds). Minimum 8 characters required.

## Development

```bash
# Terminal 1 — Start backend with auto-reload
cd backend
npm run dev

# Terminal 2 — Start frontend with HMR
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

## License

MIT
