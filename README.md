# Chatty

A real-time chat application with room-based conversations, file sharing, and rich messaging features. Built with a modern stack using React + Vite on the frontend and NestJS on the backend.

---

## Tech Stack

### Frontend (`app/`)
- **React 19** + **TypeScript 6** - UI framework
- **Vite 8** - Build tool & dev server with HMR
- **Tailwind CSS 4** - Utility-first styling with dark mode
- **shadcn/ui** (via `@base-ui/react`) - Headless UI primitives
- **React Router 7** - Client-side routing
- **Axios** - HTTP client
- **Socket.IO Client** - Real-time WebSocket communication
- **Zustand** - Lightweight state management
- **react-hot-toast** - Toast notifications
- **lucide-react** - Icon library
- **class-variance-authority** + **tailwind-merge** - Component variant utilities

### Backend (`server/`)
- **NestJS 11** - Progressive Node.js framework (Express under the hood)
- **TypeScript 5** - Language
- **MongoDB 7** + **Mongoose 9** - Primary database & ODM
- **Redis 7** - Caching, pub/sub, job queues
- **Socket.IO 4** - WebSocket real-time engine
- **Passport** + **JWT** - Authentication (access & refresh tokens)
- **Bull** - Background job queue processing
- **@nestjs/schedule** - Cron job scheduling
- **Swagger** - Auto-generated API documentation
- **Multer** - File upload handling
- **class-validator** + **class-transformer** + **Zod** - Validation
- **bcrypt** - Password hashing (12 rounds)

### Infrastructure
- **Bun** - Package manager, runtime, and bundler for both apps
- **Docker** + **Docker Compose** - Containerized MongoDB, Redis, and the app
- **Redis Commander** + **Mongo Express** - Management UIs (via Docker)

---

## Features

- **Real-time messaging** via Socket.IO with typing indicators and read receipts
- **Room-based conversations** - direct messages, group chats, and channels
- **User authentication** with JWT (access + refresh tokens)
- **File sharing** - upload images, videos, and documents (up to 10MB)
- **Message editing** and soft-deletion
- **Edit message modal** and **delete confirmation modal**
- **Online presence tracking** via WebSocket events
- **Reply to messages** with quoted context
- **User roles** - user, moderator, admin
- **Caching layer** - Redis with automatic in-memory fallback
- **Background jobs** - message cleanup, notifications, stats generation
- **Scheduled cron jobs** - daily maintenance, periodic statistics
- **Scalable architecture** - Redis adapter enables multi-instance Socket.IO
- **Rate limiting** via @nestjs/throttler
- **Health monitoring** endpoints (DB, cache, memory)
- **Responsive UI** with dark mode support
- **Auto-generated Swagger API docs**

---

## Project Structure

```
chatty/
├── app/                          # Frontend (React + Vite)
│   ├── src/
│   │   ├── main.tsx              # React entry point
│   │   ├── App.tsx               # Root component (routes, auth provider)
│   │   ├── config/               # API configuration
│   │   ├── context/              # AuthProvider, AuthContext
│   │   ├── hooks/                # useAuth, useChat, useApi
│   │   ├── services/             # auth.service, chat.service, socket.service
│   │   ├── pages/                # ChatPage, LoginPage, RegisterPage
│   │   └── components/           # UI components (Auth, Chat, Room, Layout, ui)
│   ├── package.json
│   └── vite.config.ts            # Vite config with dev proxy
│
└── server/                       # Backend (NestJS)
    ├── src/
    │   ├── main.ts               # Bootstrap (NestFactory, Swagger, CORS)
    │   ├── app.module.ts         # Root module
    │   ├── config/               # Zod-validated env config
    │   ├── common/               # Guards, filters, interceptors, pipes, decorators
    │   ├── shared/               # Database + Cache modules
    │   ├── sockets/              # Socket.IO Redis adapter infrastructure
    │   ├── jobs/                 # Bull queues + cron jobs
    │   └── modules/
    │       ├── auth/             # Authentication (JWT, Passport strategies)
    │       ├── user/             # User CRUD & profile
    │       ├── chat/             # Messages, rooms, WebSocket gateway
    │       └── upload/           # File upload/download
    ├── test/                     # Unit, integration & e2e tests
    ├── package.json
    ├── Dockerfile
    └── docker-compose.yml        # MongoDB + Redis + App + management UIs
```

---

## Prerequisites

- **Bun** >= 1.x ([install](https://bun.sh/docs/installation))
- **Node.js** >= 20 (if not using Bun as runtime)
- **MongoDB** >= 7.0 (or via Docker)
- **Redis** >= 7.0 (or via Docker)

---

## Getting Started

### 1. Clone and setup environment

```bash
# Copy environment files
cp server/.env.example server/.env
cp app/.env.example app/.env
```

Edit the `.env` files with your configuration. The defaults work with a local Docker setup.

### 2. Start infrastructure with Docker (recommended)

```bash
cd server
docker compose up -d
```

This starts: MongoDB 7, Redis 7, Redis Commander (port 8081), Mongo Express (port 8082).

### 3. Install dependencies

```bash
# Backend
cd server && bun install

# Frontend (in a separate terminal)
cd app && bun install
```

### 4. Run the application

```bash
# Backend (watch mode) - http://localhost:3000
cd server && bun run start:dev

# Frontend (dev server) - http://localhost:5173
cd app && bun run dev
```

The Vite dev server proxies `/api`, `/uploads`, and `/socket.io` to the backend automatically.

---

## Available Scripts

### Frontend (`app/`)

| Script | Description |
|--------|-------------|
| `bun run dev` | Start Vite dev server with HMR |
| `bun run build` | TypeScript check + production build |
| `bun run lint` | Lint all source files |
| `bun run preview` | Preview production build |

### Backend (`server/`)

| Script | Description |
|--------|-------------|
| `bun run start:dev` | Development with watch mode |
| `bun run start:prod` | Production from compiled output |
| `bun run build` | Compile NestJS project |
| `bun run lint` | Lint and auto-fix |
| `bun run test` | Run unit tests |
| `bun run test:e2e` | Run end-to-end tests |
| `bun run test:cov` | Run tests with coverage report |

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `API_PREFIX` | Global API prefix | `api/v1` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/chatty` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `JWT_SECRET` | Access token signing secret | - |
| `JWT_EXPIRATION` | Access token lifetime | `15m` |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | - |
| `JWT_REFRESH_EXPIRATION` | Refresh token lifetime | `7d` |
| `MAX_FILE_SIZE` | Max upload file size (bytes) | `10485760` (10MB) |
| `THROTTLE_TTL` | Rate limit window (ms) | `60000` |
| `THROTTLE_LIMIT` | Max requests per window | `100` |

### Frontend (`app/.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:3000` |
| `VITE_WS_URL` | WebSocket URL | `http://localhost:3000` |
| `VITE_APP_NAME` | Application name | `Chatty` |

---

## API Documentation

When the server is running, Swagger API documentation is available at:

```
http://localhost:3000/api
```

---

## Authentication Flow

1. **Register** - `POST /api/v1/auth/register` - Creates user, returns JWT tokens
2. **Login** - `POST /api/v1/auth/login` - Validates credentials, returns tokens
3. **Authenticated requests** - Include `Authorization: Bearer <access_token>` header
4. **Token refresh** - `POST /api/v1/auth/refresh` with `refreshToken` body when access token expires
5. **Logout** - `POST /api/v1/auth/logout` - Sets user offline

---

## WebSocket Events

Namespace: `/chat`

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `message:send` | `{ roomId, content, type?, replyTo? }` | Send a message |
| `message:edit` | `{ messageId, content }` | Edit own message |
| `message:delete` | `{ messageId }` | Soft-delete message |
| `message:typing` | `{ roomId, isTyping }` | Typing indicator |
| `message:read` | `{ messageId }` | Mark message as read |
| `room:join` | `{ roomId }` | Join a room |
| `room:leave` | `{ roomId }` | Leave a room |

### Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `message:new` | `Message` | New message in room |
| `message:edited` | `{ messageId, content, editedAt }` | Message edited |
| `message:deleted` | `{ messageId, roomId }` | Message deleted |
| `message:typing` | `{ username, isTyping }` | Someone is typing |
| `message:read-receipt` | `{ messageId, userId, readAt }` | Message read |
| `user:status` | `{ userId, isOnline, lastSeen }` | User status change |

---

## Database Models

### User (`users` collection)
- `username` (unique, 3-30 chars), `email` (unique)
- `password` (bcrypt-hashed, excluded from queries by default)
- `displayName`, `avatar`, `roles` (user/admin/moderator)
- `isOnline`, `lastSeen`

### Message (`messages` collection)
- `roomId` (ref Room), `senderId` (ref User, nullable for system msgs)
- `content` (max 5000 chars), `type` (text/image/video/file/link/system)
- `attachments` array with `{url, filename, mimetype, size}`
- `replyTo` (ref Message), `editedAt`, `deletedAt` (soft delete)
- `readBy` (array of User refs)
- TTL index auto-deletes messages after 30 days

### Room (`rooms` collection)
- `name` (1-100 chars), `type` (direct/group/channel)
- `participants`, `admins` (arrays of User refs)
- `lastMessage` (embedded summary of most recent message)

---

## Testing

```bash
# Unit tests
cd server && bun run test

# E2E tests (requires MongoDB)
cd server && bun run test:e2e

# With coverage
cd server && bun run test:cov
```

---

## Docker Deployment

```bash
cd server
docker compose up -d --build
```

This builds the NestJS app and starts it alongside MongoDB, Redis, Redis Commander, and Mongo Express.

---

## License

MIT
