# CodeMandli — Developer Collaboration Platform

A full-stack social networking and collaboration platform built for developers to connect, discover peers by technical skills, share knowledge, collaborate on software projects, and message in real time.

## Features

- **Authentication & Security**: JWT authentication, password hashing with `bcrypt`, SHA-256 hashed verification/reset tokens at rest, password change, rate limiting (`express-rate-limit`), Helmet HTTP security headers, NoSQL/regex input sanitization, upload ownership checks, and role-based access control (`user`, `admin`).
- **Developer Profiles**: Full name, bio, location, avatar & cover image uploads, profile completion meter, skills, work experience, education, GitHub/LinkedIn/Portfolio links, GitHub repositories showcase, user blocking/unblocking, projects showcase, developer activity timeline, and public profile viewing (`/profile/:userId`).
- **Dynamic Dashboard**: Database-driven statistics (connections, projects, posts, profile views, unread messages), profile completion indicator, skill-matched suggested developers, trending projects, recent activity feed, pending connection requests, and quick actions.
- **Developer Discovery & Networking**: Debounced search by name, username, or technology, filter by skills and experience level, skill match scores, profile preview modal, send/cancel/accept/reject connection requests, and manage existing connections.
- **Social Feed**: Create, edit, and delete posts with image attachments and syntax-styled code snippets, automatic `#hashtag` extraction & trending tags, bookmarks, like/unlike, nested comments and replies, search, sorting, and pagination.
- **Project Collaboration**: Create, edit, and delete projects, bookmark saved projects, filter by category/status/skills, request to join or invite collaborators directly, approve/reject collaboration requests and invitations, manage member roles, and track project tasks & milestones.
- **Real-Time Messaging**: Authenticated Socket.IO 1-to-1 and group chats, message pagination, online/offline presence, typing indicators, read receipts, and secure file/image sharing.
- **Notifications & Global Search**: Real-time Socket.IO notification alerts with deep-link navigation, unread badge counts, mark-as-read, mark-all-read, and global `Ctrl+K` search across developers, projects, and posts.
- **File Uploads**: Cloudinary integration with automatic local `/uploads` fallback when Cloudinary credentials are not configured, ownership-tracked deletions, plus file type/size validation (5MB limit).
- **Admin Panel**: Platform metrics & analytics charts (projects by category, reports breakdown, daily signups/posts), user management (suspend/activate/delete), report queue resolution/dismissal, and post/project moderation.

## Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS 3, React Router v6, Axios, Context API, Socket.IO Client, Lucide React, React Hot Toast
- **Backend**: Node.js (ESM), Express 5, Mongoose 9, JWT, `bcrypt`, Socket.IO 4, Multer, Cloudinary, Nodemailer, Redis, `express-validator`, Helmet, CORS
- **Database**: MongoDB (11 collections: `User`, `Profile`, `Project`, `Post`, `Comment`, `Connection`, `CollaborationRequest`, `Conversation`, `Message`, `Notification`, `Report`)
- **Testing**: Jest 29, Supertest, MongoDB Memory Server, Playwright E2E, ESLint

## Project Structure

```
CodeMandli/
├── .github/workflows/ci.yml
├── docker-compose.yml
├── deploy.sh
├── backend/
│   ├── src/
│   │   ├── config/          # database, redis, cloudinary
│   │   ├── controllers/     # route handlers
│   │   ├── middleware/      # auth, errorHandler, rateLimiter, upload, validateObjectId
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express v5 routers (/api/v1/*)
│   │   ├── services/        # auth email/token services
│   │   ├── sockets/         # authenticated Socket.IO server
│   │   ├── tests/           # Jest + Supertest suites
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler, notify, pagination, sanitize
│   │   ├── validators/      # express-validator chains
│   │   ├── app.js
│   │   └── index.js
│   ├── .env.example
│   ├── Dockerfile
│   ├── jest.config.js
│   └── package.json
└── frontend/
    ├── e2e/                 # Playwright E2E tests
    ├── src/
    │   ├── components/      # Layout with notifications & theme toggle
    │   ├── context/         # AuthContext, SocketContext
    │   ├── pages/           # Login, Register, Forgot/ResetPassword, Dashboard, Discover, Profile, Feed, Projects, ProjectDetail, Chat, Notifications, Admin
    │   ├── utils/           # Axios client + upload helpers
    │   ├── App.jsx
    │   └── main.jsx
    ├── Dockerfile
    ├── nginx.conf
    ├── playwright.config.js
    └── package.json
```

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Update MONGODB_URI and JWT_SECRET in .env
npm run dev
```
Backend runs at `http://localhost:5000` with health check at `GET /api/v1/health`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## Running Tests

### Backend API & Integration Tests (Jest + Supertest)
```bash
cd backend
npm test
```

### Frontend Lint & Production Build
```bash
cd frontend
npm run lint
npm run build
```

### End-to-End Browser Tests (Playwright)
Ensure both backend (`:5000`) and frontend (`:5173`) are running, then run:
```bash
cd frontend
npm run test:e2e
```

## Docker Deployment

```bash
docker-compose up -d --build
```
- Frontend (Nginx): `http://localhost` (proxies `/api`, `/uploads`, and `/socket.io` to `backend:5000`)
- Backend API: `http://localhost:5000`
- MongoDB: `localhost:27017`
- Redis: `localhost:6379`

## Key API Endpoints (`/api/v1`)

| Domain | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password/:token`, `POST /auth/verify-email/:token`, `PUT /auth/change-password` |
| Users | `GET /users`, `GET /users/search`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id` |
| Profiles | `GET /profiles/me`, `PUT /profiles/me`, `GET /profiles/:userId` |
| Connections | `GET /connections`, `GET /connections/requests`, `GET /connections/discover`, `POST /connections/:userId/request`, `DELETE /connections/:requestId/cancel`, `PUT /connections/:requestId/accept`, `PUT /connections/:requestId/reject`, `DELETE /connections/:userId` |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/activity`, `GET /dashboard/pending-requests`, `GET /dashboard/overview` |
| Posts & Comments | `GET /posts`, `POST /posts`, `PUT /posts/:id`, `DELETE /posts/:id`, `POST /posts/:id/like`, `GET /posts/:id/comments`, `POST /comments/posts/:postId/comments`, `POST /comments/:id/reply`, `DELETE /comments/:id` |
| Projects & Collaborations | `GET /projects`, `GET /projects/:id`, `POST /projects`, `PUT /projects/:id`, `DELETE /projects/:id`, `POST /projects/:id/members`, `PUT /projects/:id/members/:userId/role`, `DELETE /projects/:id/members/:userId`, `GET /collaborations`, `POST /collaborations/:projectId/request`, `PUT /collaborations/:requestId/accept`, `PUT /collaborations/:requestId/reject` |
| Chat | `GET /chat/conversations`, `POST /chat/conversations`, `GET /chat/conversations/:conversationId/messages`, `POST /chat/conversations/:conversationId/messages`, `PUT /chat/conversations/:conversationId/read` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id` |
| Upload | `POST /upload/image`, `POST /upload/images`, `DELETE /upload/image/:publicId` |
| Reports & Admin | `POST /reports`, `GET /admin/stats`, `GET /admin/activity`, `GET /admin/users`, `PUT /admin/users/:id/suspend`, `PUT /admin/users/:id/activate`, `DELETE /admin/users/:id`, `GET /admin/reports`, `PUT /admin/reports/:id/resolve`, `PUT /admin/reports/:id/dismiss`, `GET /admin/posts`, `DELETE /admin/posts/:id`, `GET /admin/projects`, `DELETE /admin/projects/:id` |
