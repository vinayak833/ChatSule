# 💬 Real-Time Chat & Collaboration Platform

[![CI Pipeline](https://github.com/your-username/realtime-chat-app/actions/workflows/ci.yml/badge.svg)](https://github.com/your-username/realtime-chat-app/actions)
[![React 19](https://img.shields.io/badge/React-19.0-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-4.21-black?logo=express&logoColor=white)](https://expressjs.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.8-010101?logo=socketdotio&logoColor=white)](https://socket.io/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47a248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vitest](https://img.shields.io/badge/Vitest-Tested-fcc72b?logo=vitest&logoColor=black)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A production-ready, full-stack real-time messaging and peer collaboration web application built with the **MERN stack**, **Socket.io**, **Tailwind CSS**, and **Zustand**. Designed for low-latency bidirectional communication, security-hardened against common vulnerabilities, and architected for both standalone local development and cloud container deployments.

---

## 🌐 Live Demo & Preview

- **Live Application:** [https://realtime-chat-app.onrender.com](https://your-demo-url.onrender.com) *(Demo placeholder)*
- **API Health Endpoint:** `https://your-demo-url.onrender.com/api/health`

### Screenshots

| Dashboard & Real-Time Chat | Voice & Video Calling |
| :---: | :---: |
| ![Chat Dashboard](./docs/screenshots/chat-dashboard.png) *(Screenshot placeholder)* | ![Call Overlay](./docs/screenshots/call-overlay.png) *(Screenshot placeholder)* |

| Dark / Light & Customization | 2FA Security & Settings |
| :---: | :---: |
| ![Theme Customization](./docs/screenshots/themes.png) *(Screenshot placeholder)* | ![Security & 2FA](./docs/screenshots/security-settings.png) *(Screenshot placeholder)* |

---

## ✨ Features

### ⚡ Real-Time Messaging & Rooms
- **Direct & Group Chats:** One-on-one private rooms with request acceptance flows and multi-member groups with dynamic member invitation and admin controls.
- **Room-Level Isolation:** Socket.io room partitioning guarantees clients only receive message streams and typing events for conversations they belong to.
- **Optimistic UI Reconciliation:** Client immediately renders sent messages with temporary IDs; seamlessly swaps with confirmed server records upon WebSocket acknowledgment.
- **Cursor-Based Pagination:** Timestamp-anchored message retrieval prevents duplicates or skips when new messages arrive while scrolling history.
- **Rich Message Payloads:**
  - Standard formatted text with real-time keyword search highlight.
  - In-thread quoted replies.
  - Scheduled time-locked messages that unlock automatically at a target timestamp.
  - Interactive audio voice notes with waveform visualization and progress tracking.
  - Image attachments with full-screen lightbox preview.
  - Document attachments with safe download links.
  - Live emoji reactions with multi-user count badges.
  - Message editing with edit history badges and soft/hard message deletions.
  - Pinned messages tray for quick thread navigation.

### 📞 WebRTC Audio & Video Calling
- Direct browser-to-browser peer communication for voice and video calling.
- Integrated incoming call modal, ring sound notifications, and real-time call duration logs recorded in the conversation stream with instant call-back triggers.

### 🛡️ Enterprise-Grade Security
- **Strict JWT Secret Verification:** Fails hard at server boot if `JWT_SECRET` is unset; no insecure fallbacks.
- **Rate Limiting:** IP-based strict limits (15 requests / 15 minutes) on sensitive authentication endpoints (`/api/auth/login`, `/api/auth/register`).
- **Helmet HTTP Headers:** Strict Content Security Policy (CSP), frameguard, cross-domain protection, and MIME type sniffing prevention.
- **Restricted CORS:** Configurable origin allowlists via `CLIENT_URL` across both Express REST endpoints and Socket.io handshakes.
- **Upload Validation & Sanitization:** Strict MIME type and extension allowlist (images, PDFs, documents) with filename sanitization and 10MB payload size limits.
- **Two-Factor Authentication (2FA/TOTP):** Cryptographic TOTP setup compatible with Google Authenticator, including 8-digit emergency backup recovery codes.
- **Session Auditing:** Track and inspect active device IP addresses, browser agents, and revoke individual sessions remotely.

### 🎨 Modern UX & Personalization
- **3D Animal Avatars:** Integrated high-quality animal avatar collection (Fox, Panda, Tiger, Koala, Lion, Bear, Rabbit, Cat, Dog) with deterministic profile assignment.
- **Appearance Customization:** System/Dark/Light theme switcher, 5 vibrant accent colors, and adjustable typography scaling.
- **Global Error Boundaries:** Graceful React 19 crash catchers preventing entire app unmounts with one-click retry actions.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend Client (React 19 + Vite)"]
        UI["React UI (Tailwind CSS)"]
        Zustand["Zustand Store (Auth, Chat, UI, Call)"]
        SocketClient["Socket.io Client"]
        WebRTC["WebRTC Peer Connection"]
        UI --> Zustand
        Zustand --> SocketClient
        UI --> WebRTC
    end

    subgraph Server["Backend Server (Node.js + Express)"]
        HTTP["HTTP / Reverse Proxy (server.js)"]
        Helmet["Security Layer (Helmet, CORS, Rate-Limit)"]
        API["Express REST Routers (/api)"]
        SocketServer["Socket.io Engine (Authenticated Rooms)"]
        Uploads["Multer Upload Middleware (MIME Validated)"]
        EmailService["Nodemailer Email Service (SMTP)"]
        
        HTTP --> Helmet
        Helmet --> API
        Helmet --> SocketServer
        API --> Uploads
        API --> EmailService
    end

    subgraph Data["Persistence & Storage Layer"]
        Mongoose["MongoDB Atlas / Local MongoDB"]
        InMemory["Auto-Adapting In-Memory Store (Demo Fallback)"]
        LocalStorage["Local Uploads Directory (/uploads)"]
    end

    SocketClient <-->|WebSocket WSS| SocketServer
    UI <-->|HTTPS REST| API
    WebRTC <-->|Direct P2P Stream| WebRTC
    API --> Mongoose
    API --> InMemory
    Uploads --> LocalStorage
```

---

## 💻 Tech Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, Zustand 5, Motion (Framer Motion), Lucide React |
| **Backend** | Node.js 20, Express 4.21, Socket.io 4.8, Mongoose 9, Multer 2.2 |
| **Security** | Helmet 8, Express-Rate-Limit 8, Bcryptjs, JsonWebToken, Speakeasy (TOTP), Zod 4 |
| **Mail & Notifications** | Nodemailer (SMTP), HTML5 Desktop Notifications API |
| **Testing** | Vitest 5, Supertest, React Testing Library |
| **DevOps & Containers** | Docker, Docker Compose, GitHub Actions CI |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `v20.x` or higher
- **npm**: `v10.x` or higher
- *(Optional)* **MongoDB**: Running instance (local or MongoDB Atlas connection string). If omitted, the server automatically starts in zero-config In-Memory Mode with pre-seeded demo users!
- *(Optional)* **Docker & Docker Compose**

### 1. Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/your-username/realtime-chat-app.git
cd realtime-chat-app

# 2. Install dependencies
npm install

# 3. Create your environment file
cp .env.example .env
```

Open `.env` and configure your credentials (a minimum 32-character `JWT_SECRET` is required):

```env
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
JWT_SECRET=your-secure-random-32-character-secret-key-here!
```

```bash
# 4. Start development server (serves frontend Vite dev server & backend API together)
npm run dev
```

Visit `http://localhost:3000` in your browser.

---

### 2. Running with Docker Compose

To spin up the entire application along with a dedicated MongoDB container:

```bash
# Build and run containers in detached mode
docker-compose up --build -d

# View real-time container logs
docker-compose logs -f app

# Stop containers
docker-compose down
```

The application will be accessible at `http://localhost:3000`.

---

## 🧪 Testing & Verification

The project includes unit tests for state stores, database layer tests, and end-to-end API integration tests using **Vitest** and **Supertest**:

```bash
# Run all test suites
npm test

# Run tests in watch mode during development
npm run test:watch

# Build the production bundle
npm run build
```

---

## ⚙️ Environment Variables Reference

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `3000` | Port for the HTTP and Socket.io server. |
| `NODE_ENV` | No | `development` | Environment mode (`development` or `production`). |
| `CLIENT_URL` | No | `*` (dev) | Allowed CORS origin(s) for REST and WebSockets (comma-separated for multiples). |
| `JWT_SECRET` | **Yes** | *None* | Cryptographic key for signing authentication tokens (min 32 characters). |
| `MONGODB_URI` | No | *In-Memory* | MongoDB connection URI. Falls back to in-memory store if unset. |
| `SMTP_HOST` | No | *None* | SMTP server hostname for transactional emails (e.g. `smtp.sendgrid.net`). |
| `SMTP_PORT` | No | `587` | SMTP port (`587` for TLS, `465` for SSL). |
| `SMTP_USER` | No | *None* | SMTP authentication username. |
| `SMTP_PASS` | No | *None* | SMTP authentication password or API key. |
| `SMTP_SECURE` | No | `false` | Set to `true` for port 465 SSL connections. |
| `EMAIL_FROM` | No | *None* | Default sender address (e.g. `"Chat App" <noreply@yourdomain.com>`). |

---

## 📡 API Endpoint Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | No | Create user account with name, email, password, and avatar. |
| `POST` | `/api/auth/login` | No | Authenticate user credentials and receive JWT. |
| `GET` | `/api/auth/me` | Yes | Retrieve profile details of currently authenticated user. |
| `GET` | `/api/auth/demo-accounts`| No | List seeded demo accounts for instant evaluation. |

### Conversations (`/api/conversations`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/conversations` | Yes | List all conversations the user participates in. |
| `POST` | `/api/conversations` | Yes | Create a new direct or group conversation. |
| `PUT` | `/api/conversations/:id/accept` | Yes | Accept a pending one-on-one direct message request. |
| `PUT` | `/api/conversations/:id/participants` | Yes | Add or remove participants from group conversation. |
| `PUT` | `/api/conversations/:id/group-name` | Yes | Rename group title (admin only). |

### Messages & Files (`/api/messages`, `/api/upload`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/messages/:conversationId` | Yes | Fetch messages with cursor pagination (`?limit=30&before=timestamp`). |
| `POST` | `/api/messages/:conversationId/read` | Yes | Mark conversation messages as read. |
| `POST` | `/api/upload` | Yes | Upload attachment with MIME sanitization (max 10MB). |

### System & Health (`/api/health`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Service liveness probe returning `{ status: "ok", database: "mongodb" \| "in-memory-demo" }`. |

---

## 🔌 Socket.io Events Catalog

### Client ➡️ Server
- `room:join` — `{ conversationId }`: Join isolated socket channel. Rejects unauthenticated connections and non-participants.
- `room:leave` — `{ conversationId }`: Leave socket channel.
- `message:send` — `{ conversationId, content, attachments, tempId, unlockAt }`: Transmit new message payload.
- `message:reaction` — `{ conversationId, messageId, emoji }`: Emit live emoji reaction.
- `typing:start` / `typing:stop` — `{ conversationId }`: Broadcast typing activity to room peers.
- `call:initiate` — `{ conversationId, type, recipientId }`: Request voice or video call.
- `call:signal` — `{ conversationId, signalData, targetUserId }`: Relay WebRTC SDP offers/answers and ICE candidates.

### Server ➡️ Client
- `message:new` — Emits persisted message payload to room members.
- `message:reaction` — Broadcasts reaction changes to conversation participants.
- `typing:user_start` / `typing:user_stop` — Broadcasts peer typing states.
- `user:status` — Broadcasts global online/offline presence changes.
- `call:incoming` / `call:answered` / `call:ended` — Real-time WebRTC session signaling.

---

## 🚢 Deployment Guide

### Deploying "All-in-One" on Render

Render's Web Service model runs both the backend API and serves the production-built Vite frontend bundle in a single container:

1. **Create a Web Service** on [Render](https://render.com/).
2. Connect your GitHub repository.
3. Configure the build and start settings:
   - **Environment:** `Node`
   - **Node Version:** `20`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. In the **Environment Variables** tab, define:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = `(generate a 32+ character secure secret)`
   - `CLIENT_URL` = `https://your-service-name.onrender.com`
   - `MONGODB_URI` = `mongodb+srv://<user>:<password>@cluster.mongodb.net/chat?retryWrites=true&w=majority`
5. Click **Deploy Web Service**.

---

## 🏛️ Architectural Decisions

### 1. Socket.io Rooms vs. Global Broadcasts
- **Design Decision**: Individual WebSocket connections are grouped into dedicated rooms keyed by conversation ID (`socket.join(conversationId)`).
- **Rationale**: Broadcasting messages globally and filtering them on the client-side wastes substantial server outbound bandwidth and exposes message metadata to unauthorized users. Room-based isolation ensures:
  - Message events are strictly distributed *only* to active sockets of authorized participants within that conversation.
  - Sockets join relevant rooms immediately upon selecting a conversation, keeping memory footprints small and scaling seamlessly to thousands of simultaneous chat rooms.

### 2. Reliable Offline Reconnection & State Sync
- **Design Decision**: Reconnection synchronization utilizes standard REST APIs as a fallback, rather than queuing WebSocket states in memory.
- **Rationale**: Sockets can disconnect due to tunnel timeouts or transient network loss. To prevent data gaps:
  - On `'connect'` or `'reconnect'` events, the client triggers a background API sync to fetch the latest conversations and missed messages using cursor-based pagination.
  - Handshake authentication occurs during *every* socket connection using the JWT payload, preventing unauthenticated clients from connecting.

### 3. Optimistic UI Updates & Reconciliation
- **Design Decision**: Messages sent by the user are immediately appended to the local message list using a unique temporary ID (`temp-timestamp`).
- **Rationale**:
  - The message is displayed in a loading state on the client side without waiting for network transport roundtrips, maintaining an instant, responsive feel.
  - When the server successfully saves the message to MongoDB and broadcasts it back via `message:new`, the client reconciles the state by finding the `tempId` and replacing it with the database-final message object (including the real MongoDB `_id` and formatted timestamp), removing any loading indicators.

### 4. Hybrid Auto-Adapting Storage
- **Design Decision**: The backend automatically attempts to connect to MongoDB Atlas if `MONGODB_URI` is provided in environment secrets. If not set, it seamlessly activates an in-memory fallback store pre-seeded with mock conversations.
- **Rationale**: This guarantees a functioning "it-just-works" demo in the sandboxed preview environment out of the box, while remaining 100% production-ready for MongoDB Atlas integration.

---

## 🔮 Future Improvements

1. **Redis Pub/Sub Socket Adapter:** Integrate `@socket.io/redis-adapter` to distribute socket events horizontally across multiple autoscaled server nodes.
2. **Cloud Object Storage (S3 / Cloudinary):** Swap local `/uploads` disk storage with AWS S3 pre-signed URLs or Cloudinary for distributed media delivery.
3. **WebRTC SFU Gateway:** Transition 1-on-1 peer mesh to an SFU (Selective Forwarding Unit) media server (e.g., LiveKit or mediasoup) to support high-occupancy group video meetings.
4. **End-to-End Encryption (E2EE):** Incorporate the Signal Protocol (Double Ratchet) client-side so message payloads are unreadable even to database administrators.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
