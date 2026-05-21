# CloudVault — Enterprise Cloud File Management System

A **premium, demo-ready** cloud file management SaaS UI — polished like Google Drive / Dropbox, runnable with **only Node.js and npm**. No MongoDB, Redis, Docker, or cloud keys required for the default demo.

![CloudVault](https://img.shields.io/badge/React-18-blue) ![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![Demo Mode](https://img.shields.io/badge/Demo-Offline-purple) ![License](https://img.shields.io/badge/License-MIT-yellow)

## Quick Start (Demo — recommended)

```bash
npm install
npm run dev
```

Open **http://localhost:5173** and sign in:

| Role  | Email | Password |
|-------|-------|----------|
| Admin | `admin@cloudvault.demo` | `password123` |
| User  | `user@cloudvault.demo` | `password123` |

**Share link demo:** `/share/demo-share-q4` (public) or `/share/demo-secure-deck` (password: `demo123`)

### What runs in demo mode

- **26+ seeded files** (PDF, images, video, Office, ZIP) with folders, trash, stars
- **Simulated auth** (Zustand + localStorage session)
- **Mock API** with realistic delays — uploads use `FileReader` / blob URLs
- **Dashboard** analytics (Recharts), **admin** charts, **notifications** center
- **File preview** modal (images, PDF iframe, video)
- Works **offline** after first load

Set `VITE_DEMO_MODE=false` in `client/.env` only if you run the legacy Express API under `server/`.

---

## Full-stack backend (optional)

The `server/` folder retains the original enterprise API (MongoDB, Redis, BullMQ, etc.) for advanced deployments. It is **not required** for interviews or local demos.

A production-grade, full-stack SaaS platform for cloud file management with MongoDB, Redis, JWT authentication, Cloudinary/S3 storage, email notifications, and a modern React dashboard.

## Features

### Authentication & Security
- JWT access + refresh tokens (HTTP-only cookies)
- **Refresh token rotation** (bcrypt-hashed refresh stored server-side)
- **`tokenVersion`** invalidates all sessions on password reset
- **Reuse detection**: invalid refresh with valid user revokes all sessions
- Auth audit events (`login_failed`, `refresh_token_reuse`, etc.) in ActivityLog
- Email verification & password reset
- Role-based access (Admin / User)
- Helmet, rate limiting, XSS protection, Mongo sanitization, CSRF
- Optional `COOKIE_DOMAIN` for production cookie scope

### File Management
- Drag & drop multi-file upload with progress
- **Magic-byte MIME validation** (`file-type`) — rejects Content-Type spoofing
- **Atomic storage quota** — concurrent-safe reservation via MongoDB `$expr` + `$inc`; automatic quota rollback if upload or `File.create` fails; releases floored at zero
- **Defense in depth** size limits (Multer + explicit check)
- **Suspicious upload audit** (`ActivityLog.suspicious_upload`) + Winston warnings
- **Antivirus hook placeholder** (`antivirusScanPlaceholder`) for future ClamAV / cloud AV
- Chunk uploads for large files (chunks bypass MIME filter; **assembled file** is validated)
- Folders, rename, move, star, trash/restore
- Folders, rename, move, star, trash/restore
- Search, sort, filter, bulk actions
- File version history & activity audit trail

### Cloud & Sharing
- Cloudinary (default) or AWS S3 storage abstraction
- Secure share links with expiration & password protection
- Download analytics

### Notifications
- Beautiful HTML email templates (welcome, verify, reset, share)
- In-app notifications
- BullMQ background email queue

### Operations
- **Graceful shutdown** (SIGTERM / SIGINT): drain HTTP (`server.close`), stop BullMQ email worker, close email queue, `mongoose.disconnect`, Redis `QUIT`; optional **`GRACEFUL_SHUTDOWN_MS`** (default 30000) then forced exit
- **Probes** (mounted before CSRF / strict rate limits): **`GET /api/v1/health/live`** (process up), **`GET /api/v1/health/ready`** (Mongo + Redis if connected at startup; **503** while draining), **`GET /api/v1/health`** (legacy OK + probe hints)
- Docker Compose **`healthcheck`** on the API service uses **`/api/v1/health/ready`**

### Admin Panel
- User management, file moderation, system analytics

### UI/UX
- Glassmorphism design, Framer Motion animations
- Dark/light mode, responsive layout
- Recharts analytics dashboard

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌──────────────┐
│   React     │────▶│   Express   │────▶│   MongoDB    │
│   (Vite)    │     │   API       │     │   Atlas      │
└─────────────┘     └──────┬──────┘     └──────────────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         ┌────────┐  ┌──────────┐  ┌───────────┐
         │ Redis  │  │ BullMQ   │  │ Cloudinary│
         │ Cache  │  │ Emails   │  │ / S3      │
         └────────┘  └──────────┘  └───────────┘
```

## Project Structure

```
├── client/                 # React + Vite frontend
│   └── src/
│       ├── components/     # UI & feature components
│       ├── pages/          # Route pages
│       ├── services/       # API clients
│       └── store/          # Zustand state
├── server/                 # Express API
│   └── src/
│       ├── config/         # DB, Redis, env, Swagger
│       ├── controllers/    # Route handlers
│       ├── models/         # Mongoose schemas
│       ├── services/       # Business logic
│       ├── jobs/           # BullMQ workers
│       └── emails/         # HTML templates
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Full-stack Quick Start (optional)

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Redis (local or Upstash)
- Cloudinary account (or AWS S3)
- SMTP credentials (Gmail App Password works)

### 1. Clone & Install

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Environment Setup

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` with your credentials. Key variables:

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Min 32 characters |
| `JWT_REFRESH_SECRET` | Min 32 characters |
| `REDIS_URL` | Redis connection URL |
| `CLOUDINARY_*` | Cloudinary credentials |
| `SMTP_*` | Email SMTP settings |
| `CLIENT_URL` | `http://localhost:5173` |

Client `.env`:
```
VITE_API_URL=http://localhost:5000/api/v1
```

### 3. Run with Docker (recommended)

```bash
docker-compose up -d
```

### 4. Run Locally

```bash
# Terminal 1 - API
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Swagger Docs: http://localhost:5000/api/docs

### 5. Create Admin User

Register normally, then in MongoDB:

```javascript
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "admin" } })
```

## API Documentation

Full OpenAPI docs at `/api/docs` when the server is running.

### Key Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register user |
| POST | `/api/v1/auth/login` | Login |
| GET | `/api/v1/files` | List files (paginated) |
| POST | `/api/v1/files/upload` | Upload file |
| POST | `/api/v1/share/:fileId` | Create share link |
| GET | `/api/v1/dashboard/stats` | Dashboard analytics |
| GET | `/api/v1/admin/stats` | Admin system stats |

## Deployment

### Frontend (Vercel)
1. Connect GitHub repo, set root to `client`
2. Build: `npm run build`, Output: `dist`
3. Env: `VITE_API_URL=https://your-api.onrender.com/api/v1`

### Backend (Render / Railway)
1. Deploy `server` directory
2. Set all env vars from `.env.example`
3. Start command: `npm start`

### Database & Redis
- **MongoDB Atlas** — free tier cluster
- **Upstash Redis** — serverless Redis URL for `REDIS_URL`

## Testing

```bash
cd server && npm test
cd client && npm test
```

## Screenshots

> Add screenshots of Dashboard, File Manager, Admin Panel, and Landing Page after running locally.

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, Vite, Tailwind, ShadCN, Framer Motion, React Query, Zustand |
| Backend | Node.js, Express, Mongoose, BullMQ, Winston |
| Storage | Cloudinary / AWS S3 |
| Cache | Redis (ioredis) |
| Auth | JWT, bcrypt, HTTP-only cookies |
| DevOps | Docker, GitHub Actions |

## Future Improvements

- [ ] Real-time collaboration (WebSockets)
- [ ] OAuth (Google/GitHub)
- [ ] Two-factor authentication
- [ ] Team workspaces & permissions
- [ ] Mobile app (React Native)
- [ ] Full E2E tests (Playwright)

## License

MIT © 2026 CloudVault
