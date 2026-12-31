
<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,45:312e81,100:7c3aed&height=230&section=header&text=CodeMandli&fontSize=62&fontColor=ffffff&fontAlignY=38&desc=Connect%20%E2%80%A2%20Collaborate%20%E2%80%A2%20Build&descAlignY=60&descSize=19" width="100%" alt="CodeMandli Banner" />

# 🚀 CodeMandli — Developer Collaboration Platform

### 🌐 LIVE WEBSITE: [VISIT CODEMANDLI](https://dev-connect-nu-rouge.vercel.app)

<kbd>🟢 LIVE NOW — VISIT THE APPLICATION</kbd>

**Note:** CodeMandli is live! Explore the platform, discover developers, connect with peers, share posts, collaborate on software projects, and experience real-time messaging.

[![Live Website](https://img.shields.io/badge/🌐_OPEN_LIVE_WEBSITE-7C3AED?style=for-the-badge)](https://dev-connect-nu-rouge.vercel.app)
[![Backend API](https://img.shields.io/badge/BACKEND_API-Render-2563EB?style=for-the-badge)](https://devconnect-8j6o.onrender.com/api/v1/health)
[![GitHub](https://img.shields.io/badge/GITHUB-Repository-181717?style=for-the-badge&logo=github)](https://github.com/Balram000/DevConnect)

A full-stack social networking and collaboration platform built for developers to connect, discover peers by technical skills, share knowledge, collaborate on software projects, and message in real time.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat&logo=tailwindcss)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=flat&logo=socketdotio)

</div>

---

## 📸 Project Preview

Add your actual website screenshots to `docs/screenshots/`.

<table>
<tr>
<td width="50%" align="center">

**Dashboard**

<img src="docs/screenshots/dashboard.png" width="100%" alt="Dashboard"/>

</td>
<td width="50%" align="center">

**Developer Feed**

<img src="docs/screenshots/feed.png" width="100%" alt="Feed"/>

</td>
</tr>
<tr>
<td width="50%" align="center">

**Developer Profile**

<img src="docs/screenshots/profile.png" width="100%" alt="Profile"/>

</td>
<td width="50%" align="center">

**Real-Time Chat**

<img src="docs/screenshots/chat.png" width="100%" alt="Chat"/>

</td>
</tr>
</table>

## ✨ Features

### 🔐 Authentication & Security
- JWT authentication and password hashing with bcrypt.
- SHA-256 hashed verification/reset tokens stored at rest.
- Password change and reset flows.
- Rate limiting with express-rate-limit.
- Helmet HTTP security headers.
- NoSQL/regex input sanitization.
- Upload ownership checks.
- Role-based access control (user, admin).

### 👤 Developer Profiles
- Full name, bio, location, avatar and cover image uploads.
- Profile completion meter.
- Skills, work experience and education.
- GitHub, LinkedIn and portfolio links.
- GitHub repositories showcase.
- User blocking/unblocking.
- Developer activity timeline.
- Public profile viewing.

### 📊 Dynamic Dashboard
- Connections, projects, posts and profile views statistics.
- Unread message counts.
- Profile completion indicator.
- Skill-matched developer suggestions.
- Trending projects.
- Recent activity feed.
- Pending connection requests.
- Quick actions.

### 🔎 Developer Discovery & Networking
- Debounced search by name, username or technology.
- Filter by skills and experience level.
- Skill match scores.
- Profile preview modal.
- Send, cancel, accept and reject connection requests.
- Manage existing connections.

### 📰 Social Feed
- Create, edit and delete posts.
- Image attachments.
- Syntax-styled code snippets.
- Automatic hashtag extraction.
- Trending hashtags.
- Bookmarks.
- Like/unlike.
- Nested comments and replies.
- Search, sorting and pagination.

### 🚀 Project Collaboration
- Create, edit and delete projects.
- Bookmark saved projects.
- Filter by category, status and skills.
- Request to join projects.
- Invite collaborators.
- Approve/reject collaboration requests.
- Manage member roles.
- Track project tasks and milestones.

### 💬 Real-Time Messaging
- Authenticated Socket.IO one-to-one chat.
- Group conversations.
- Message pagination.
- Online/offline presence.
- Typing indicators.
- Read receipts.
- Secure file and image sharing.

### 🔔 Notifications & Global Search
- Real-time Socket.IO notifications.
- Deep-link navigation.
- Unread badge counts.
- Mark as read and mark all as read.
- Global Ctrl+K search.
- Search developers, projects and posts.

### ☁️ File Uploads
- Cloudinary integration.
- Local `/uploads` fallback.
- Ownership-tracked deletions.
- File type and size validation (5 MB limit).

### 🛡️ Admin Panel
- Platform metrics and analytics charts.
- Projects by category.
- Reports breakdown.
- Daily signups and posts.
- User suspend, activate and delete.
- Report queue resolution/dismissal.
- Post and project moderation.

---

## 🧰 Tech Stack

### Frontend

![React](https://skillicons.dev/icons?i=react)
![Vite](https://skillicons.dev/icons?i=vite)
![Tailwind](https://skillicons.dev/icons?i=tailwind)
![JavaScript](https://skillicons.dev/icons?i=javascript)

- React 18
- Vite 5
- Tailwind CSS 3
- React Router v6
- Axios
- Context API
- Socket.IO Client
- Lucide React
- React Hot Toast

### Backend

![Node.js](https://skillicons.dev/icons?i=nodejs)
![Express](https://skillicons.dev/icons?i=express)
![MongoDB](https://skillicons.dev/icons?i=mongodb)
![Redis](https://skillicons.dev/icons?i=redis)

- Node.js (ESM)
- Express 5
- Mongoose 9
- JWT
- bcrypt
- Socket.IO 4
- Multer
- Cloudinary
- Nodemailer
- Redis
- express-validator
- Helmet
- CORS

### Database

MongoDB — 11 collections:

1. User
2. Profile
3. Project
4. Post
5. Comment
6. Connection
7. CollaborationRequest
8. Conversation
9. Message
10. Notification
11. Report

### Testing & Tools

- Jest 29
- Supertest
- MongoDB Memory Server
- Playwright E2E
- ESLint
- Docker
- Docker Compose
- Nginx
- GitHub Actions

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    A[Developer / Browser] --> B[React + Vite Frontend]

    B -->|REST API| C[Node.js + Express API]

    B <-->|Real-Time Events| D[Socket.IO]

    C --> E[(MongoDB)]
    C --> F[(Redis)]
    C --> G[Cloudinary]
    C --> H[Email Service]

    D <--> C
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant B as Backend
    participant D as Database

    U->>F: User Action
    F->>B: HTTP Request
    B->>B: Authentication & Validation
    B->>D: Database Query
    D-->>B: Database Response
    B-->>F: JSON Response
    F-->>U: Update UI
```

---

## 📁 Project Structure

```text
CodeMandli/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── docker-compose.yml
├── deploy.sh
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── index.js
│   │
│   ├── .env.example
│   ├── Dockerfile
│   ├── jest.config.js
│   └── package.json
│
└── frontend/
    ├── e2e/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── utils/
    │   ├── App.jsx
    │   └── main.jsx
    │
    ├── Dockerfile
    ├── nginx.conf
    ├── playwright.config.js
    └── package.json
```

---

## ⚙️ Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB
- Git

### 1. Clone Repository

```bash
git clone https://github.com/Balram000/DevConnect.git

cd DevConnect
```

### 2. Backend Setup

```bash
cd backend

npm install

cp .env.example .env
```

Configure your backend `.env`:

```env
NODE_ENV=development
PORT=5000

CLIENT_URL=http://localhost:5173

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret
JWT_EXPIRE=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

EMAIL_HOST=your_email_host
EMAIL_PORT=your_email_port
EMAIL_USER=your_email_username
EMAIL_PASS=your_email_password

REDIS_URL=your_redis_connection_url
```

Start backend:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

Health Check:

```text
http://localhost:5000/api/v1/health
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Create frontend `.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Start frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

> Never upload real `.env` files, passwords, API keys or JWT secrets to GitHub.

---

## 🧪 Running Tests

### Backend Tests

```bash
cd backend

npm test
```

### Frontend Lint & Build

```bash
cd frontend

npm run lint

npm run build
```

### Playwright E2E Tests

Start both frontend and backend, then:

```bash
cd frontend

npm run test:e2e
```

---

## 🐳 Docker Deployment

Run from project root:

```bash
docker-compose up -d --build
```

| Service | Address |
|---|---|
| Frontend (Nginx) | http://localhost |
| Backend API | http://localhost:5000 |
| MongoDB | localhost:27017 |
| Redis | localhost:6379 |

Nginx proxies `/api`, `/uploads` and `/socket.io` to the backend.

---

## 🔌 Key API Endpoints

Base URL:

```text
/api/v1
```

| Domain | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password/:token`, `POST /auth/verify-email/:token`, `PUT /auth/change-password` |
| Users | `GET /users`, `GET /users/search`, `GET /users/:id`, `PUT /users/:id`, `DELETE /users/:id` |
| Profiles | `GET /profiles/me`, `PUT /profiles/me`, `GET /profiles/:userId` |
| Connections | `GET /connections`, `GET /connections/requests`, `GET /connections/discover`, `POST /connections/:userId/request`, `DELETE /connections/:requestId/cancel`, `PUT /connections/:requestId/accept`, `PUT /connections/:requestId/reject`, `DELETE /connections/:userId` |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/activity`, `GET /dashboard/pending-requests`, `GET /dashboard/overview` |
| Posts | `GET /posts`, `POST /posts`, `PUT /posts/:id`, `DELETE /posts/:id`, `POST /posts/:id/like` |
| Comments | `GET /posts/:id/comments`, `POST /comments/posts/:postId/comments`, `POST /comments/:id/reply`, `DELETE /comments/:id` |
| Projects | `GET /projects`, `GET /projects/:id`, `POST /projects`, `PUT /projects/:id`, `DELETE /projects/:id` |
| Collaborations | `GET /collaborations`, `POST /collaborations/:projectId/request`, `PUT /collaborations/:requestId/accept`, `PUT /collaborations/:requestId/reject` |
| Chat | `GET /chat/conversations`, `POST /chat/conversations`, `GET /chat/conversations/:conversationId/messages`, `POST /chat/conversations/:conversationId/messages`, `PUT /chat/conversations/:conversationId/read` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id` |
| Upload | `POST /upload/image`, `POST /upload/images`, `DELETE /upload/image/:publicId` |
| Reports & Admin | `POST /reports`, `GET /admin/stats`, `GET /admin/activity`, `GET /admin/users`, `PUT /admin/users/:id/suspend`, `PUT /admin/users/:id/activate`, `DELETE /admin/users/:id`, `GET /admin/reports`, `PUT /admin/reports/:id/resolve`, `PUT /admin/reports/:id/dismiss`, `GET /admin/posts`, `DELETE /admin/posts/:id`, `GET /admin/projects`, `DELETE /admin/projects/:id` |

---

## 🗺️ Roadmap

- [ ] Improve developer discovery and skill matching.
- [ ] Enhance project collaboration workflows.
- [ ] Expand automated test coverage.
- [ ] Improve accessibility and performance.
- [ ] Add more developer community features.
- [ ] Improve documentation and contributor experience.

---

## 🤝 Contributing

Contributions, bug reports and feature suggestions are welcome!

1. Fork this repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

```bash
git checkout -b feature/your-feature

git add .

git commit -m "Add: your feature"

git push origin feature/your-feature
```

---

## 👨‍💻 Author

**Balram Sardar**

- GitHub: [@Balram000](https://github.com/Balram000)
- Repository: [CodeMandli / DevConnect](https://github.com/Balram000/DevConnect)
- Live Website: [CodeMandli](https://dev-connect-nu-rouge.vercel.app)

---

<div align="center">

### 💜 Built for Developers, by Developers.

**CONNECT • COLLABORATE • BUILD**

[⭐ Star this repository on GitHub](https://github.com/Balram000/DevConnect)

</div>
