# CHATWAVE — Real-Time Messaging Application

CHATWAVE is a production-ready real-time messaging platform built with the **MERN Stack** (MongoDB, Express.js, React.js + Vite, Node.js), **Tailwind CSS**, and **Socket.IO**. Inspired by WhatsApp Web, Telegram, and Discord, it provides instant 1-on-1 private messaging, group channels, media sharing, live typing indicators, read receipts, user blocking, and a dedicated Admin Dashboard.

---

## Features

- **Authentication & Security**
  - Registration with full name, username, email, password, and profile picture upload (Multer)
  - Login with email or username, "Remember me", and secure JWT authentication
  - Password recovery workflow (email verification code + reset)
  - Password hashing with `bcryptjs`, protected React & Express routes
- **Real-Time Messaging (Socket.IO)**
  - Instant 1-to-1 private messaging & group chat channels
  - Live online/offline presence & typing indicators
  - Delivery (`✓✓`) and read receipt (`✓✓` blue) status updates
  - Reply to messages, edit messages, delete for me / delete for everyone
  - Emoji picker, message reactions, image lightbox previews, and document attachments
  - Infinite scroll pagination for older messages & in-conversation search
  - Sound notifications (Web Audio API chime) & toast alerts
- **Conversations & Groups**
  - Pin, archive, and delete conversations
  - Create group chats with custom group avatars, add/remove members, and group admin controls
  - Search registered users by name, username, or email
- **User Profile & Settings**
  - Edit profile info, bio, and profile picture; change password
  - Dark mode & Light mode toggle, sound/notification settings, and blocked users management
- **Admin Console**
  - Dedicated `/admin/login` and `/admin/dashboard`
  - Live metrics (total users, active online users, conversations, messages, group chats, blocked accounts)
  - Inspect user details, block/unblock users, and delete accounts

---

## Project Structure

```text
mern-stack-project/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── socket/
│   ├── uploads/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on v24.20.0)
- **MongoDB** v6+ running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

---

## Setup & Local Installation

### 1. Configure Environment Variables

Copy the example environment files in both `server/` and `client/`:

```bash
# Backend
cp server/.env.example server/.env

# Frontend
cp client/.env.example client/.env
```

Update `server/.env` with your MongoDB URI, a strong `JWT_SECRET`, and your preferred default admin credentials:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/chatwave
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=CHATWAVE Admin
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@chatwave.app
ADMIN_PASSWORD=Admin@12345
```

### 2. Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Start MongoDB

Make sure MongoDB is running locally on port `27017` (or set `MONGO_URI` in `server/.env` to your MongoDB Atlas URI).

```bash
mongod --dbpath ./data/db
```

### 4. Run Backend & Frontend

Open two terminals:

**Terminal 1 — Backend API & Socket.IO (`http://localhost:5000`):**

```bash
cd server
npm run dev
```

On startup, the server connects to MongoDB and automatically seeds the default admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if it does not already exist.

**Terminal 2 — Frontend Vite App (`http://localhost:5173`):**

```bash
cd client
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Key Frontend Routes

| Route | Page |
| --- | --- |
| `/` | Landing Page |
| `/register` | User Registration |
| `/login` | User Login |
| `/forgot-password` | Password Recovery |
| `/chat` | Main Messaging Dashboard |
| `/chat/direct/:conversationId` | Private Chat View |
| `/groups` & `/chat/group/:conversationId` | Group Chat View |
| `/profile` | User Profile Management |
| `/settings` | Appearance & Notification Settings |
| `/admin/login` | Admin Portal Login |
| `/admin/dashboard` | Admin Dashboard |

---

## API Overview

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/verify-reset-code`, `POST /api/auth/reset-password`
- **Users**: `GET /api/users`, `GET /api/users/:id`, `PUT /api/users/profile`, `PUT /api/users/password`, `PUT /api/users/block/:id`
- **Conversations**: `GET /api/conversations`, `POST /api/conversations`, `POST /api/conversations/group`, `PUT /api/conversations/:id`, `DELETE /api/conversations/:id`, `PUT /api/conversations/:id/pin`, `PUT /api/conversations/:id/archive`, `PUT /api/conversations/:id/members/add`, `PUT /api/conversations/:id/members/remove`
- **Messages**: `GET /api/messages/:conversationId`, `POST /api/messages`, `PUT /api/messages/:id`, `DELETE /api/messages/:id`, `PUT /api/messages/:id/react`, `PUT /api/messages/:conversationId/read`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PUT /api/admin/users/:id/status`, `DELETE /api/admin/users/:id`

---

## Deploying to Render

This repository includes a root [package.json](package.json) and [render.yaml](render.yaml) Blueprint configured for **Render**.

### Option 1: Single Web Service (Recommended)

Express serves the built React app (`client/dist`), REST API (`/api/*`), uploads (`/uploads/*`), and Socket.IO WebSockets from one origin.

1. Create a free MongoDB cluster on **MongoDB Atlas** and copy its connection string (`MONGO_URI`), allowing access from Render (`0.0.0.0/0` in Atlas Network Access).
2. Push this repository to GitHub/GitLab.
3. In Render, click **New + → Blueprint** and select this repository (it reads [render.yaml](render.yaml)), **or** create a **Web Service** manually with:
   - **Root Directory**: *(leave blank / repo root)*
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Set these Environment Variables in Render:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<random-secret-string>`
   - `CLIENT_URL=*` *(or your exact Render URL, e.g. `https://chatwave-app.onrender.com`)*
   - `SERVE_CLIENT=true`
   - `ADMIN_EMAIL=admin@chatwave.app`
   - `ADMIN_USERNAME=admin`
   - `ADMIN_PASSWORD=<your-admin-password>`

> **Note on File Uploads on Render Free Tier**: Render's free Web Service filesystem is ephemeral across restarts/redeploys. For persistent profile pictures and file attachments in production, attach a Render Persistent Disk mounted at `server/uploads` (paid plan) or integrate cloud object storage (e.g., S3 / Cloudinary).

### Option 2: Separate Frontend Static Site + Backend Web Service

- **Backend Web Service**: Root directory `server`, Build `npm install`, Start `npm start`, `SERVE_CLIENT=false`, and `CLIENT_URL=https://your-frontend.onrender.com`.
- **Frontend Static Site**: Root directory `client`, Build `npm install && npm run build`, Publish Directory `dist`, Env vars `VITE_API_URL=https://your-backend.onrender.com/api` and `VITE_SERVER_URL=https://your-backend.onrender.com`, plus a Render Rewrite Rule `/*` → `/index.html`.

