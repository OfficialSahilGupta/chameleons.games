# Comprehensive Codebase Analysis Report: Chameleons

This document provides a full, top-to-bottom audit of the "Chameleons" codebase, designed to give you a complete understanding of the product's architecture, stack, logic, and infrastructure.

### 1. Tech Stack Inventory

**Core Architecture:**
- **Language**: TypeScript and JavaScript.
- **Project Structure**: Monorepo managed via npm workspaces (`client/`, `server/`, `shared/`).

**Frontend (`client/`):**
- **Framework**: React (v19.2) built with Vite.
- **Routing**: React Router (v7).
- **State Management**: Zustand (stores for auth, socket, and UI).
- **Styling**: TailwindCSS (v4).
- **Animations/UI Enhancements**: Framer Motion, Canvas Confetti.
- **Real-time Communication**: `socket.io-client` (v4.8.3).

**Backend (`server/`):**
- **Runtime & Framework**: Node.js (v18+) with Express (v5.2).
- **Real-time Engine**: Socket.IO (v4.8.3) combined with `@socket.io/redis-adapter` for multi-instance scaling.
- **Database Engine**: MongoDB.
- **ORM/ODM**: Mongoose (v9.8).
- **Cache & Session Store**: Redis (via `redis` client v6.1 and `connect-redis`).
- **Authentication**: JWT (`jsonwebtoken`) and Session-based (`express-session`), passwords hashed via `bcryptjs`.
- **File Uploads**: Multer (configured to save locally in `/server/uploads`).

### 2. Architecture Overview

**System Flow:**
The architecture relies on a hybrid REST and WebSocket model:
- **REST APIs**: Handle discrete, stateless actions such as user registration, login, profile updates, fetching leaderboards, and administrative tasks. 
- **WebSockets (Socket.IO)**: Manage all real-time, stateful game events (room creation, joining, clue writing, live chat, voting, and real-time synchronization of game state). 

**Data Layer**: 
- **MongoDB** is the primary source of truth, persisting users, room configurations, chat history, and game rounds.
- **Redis** operates as a transient store, specifically handling Express sessions and serving as the Pub/Sub broker for Socket.IO, enabling the backend to scale across multiple instances without losing real-time event propagation.

**Directory Structure**:
- `/client/src/`: Contains React frontend. Features `components/` for UI blocks, `pages/` for views (Landing, Room, Lobby, Admin), and `store/` for Zustand state.
- `/server/models/`: Mongoose schemas defining the DB structure.
- `/server/routes/`: Express endpoints for REST API.
- `/server/services/`: Core logic encapsulation (`GameEngine.js`, `RoomService.js`, `ChatService.js`).
- `/server/index.js`: The backend entry point. Bootstraps Express, MongoDB connection, Redis, and initializes the `GameEngine`.
- `/shared/`: Common logic/types to share between client and server.

### 3. Logic Walkthrough

- **Authentication & Users (`routes/auth.js`, `routes/user.js`)**: Users can play as guests or register. Both routes assign a JWT for API authorization and an Express session stored in Redis for stateful connection tracking (especially useful for Socket.IO `socketAuthMiddleware`).
- **Room Management (`RoomService.js`)**: Users create or join a Room. A room holds a configuration (timer, rounds, categories) and tracks active players.
- **The Game Engine (`GameEngine.js`)**: This is the heart of the business logic. It orchestrates the game loop phases: `assigning_roles` -> `clue_writing` -> `discussion` -> `voting` -> `reveal`. 
  - *Why it's designed this way*: It decouples the core game loop from raw socket connections. It maintains an in-memory `ACTIVE_GAMES` Map for ultra-fast state retrieval during active gameplay, only writing critical checkpoints (like round outcomes and final leaderboards) to MongoDB to save DB overhead. 
- **Scoring Rules**: The Chameleon is rewarded if they escape or if they are caught but correctly guess the secret word. Agents earn points only if they successfully vote out the Chameleon and the Chameleon fails to guess the word.
- **Background Jobs**: Two `setInterval` functions run in `server/index.js`. One cleans up "stale" online sessions every 3 seconds. The other acts as a garbage collector every 30 seconds, finding empty rooms where all players have disconnected and safely terminating them, thereby destroying orphaned game engine states and clearing chat history to free memory.
- **Flagged Issues / Security Smells**: 
  - ⚠️ **Hardcoded Secrets**: The deployment script (`safe_deploy.sh`) contains a plaintext, hardcoded SSH password (`89-#XXChameGens`). This is a critical security vulnerability and should be moved to a CI/CD secret manager or replaced with SSH Key authentication immediately.

### 4. Database

- **Engine**: MongoDB.
- **Configuration**: Uses Mongoose ORM. Connection string is read from the `MONGO_URI` environment variable.
- **Schemas (`/server/models`)**:
  - `User`: Stores credentials, avatars, friend relationships, and a robust `leaderboard` object tracking wins/losses across different roles (Agent vs Chameleon) and game lengths.
  - `Room`: Tracks active lobby state, connected sockets, and customized game settings.
  - `Round`: Persists historical game data for each played round (who was the chameleon, what were the clues, the final vote tally).
  - `ChatMessage` & `DirectMessage`: Persists room-wide chat and 1-on-1 private messaging histories.
- **Migrations**: MongoDB is schema-less by nature, and Mongoose enforces the schema at the application level. There are no explicit migration files (like you would find in TypeORM or Prisma). Schema updates are handled by adding fields with `default` values directly in the model files.

### 5. Local Development Setup

Follow these exact steps to run the stack on `localhost`.

**Prerequisites**:
1. Node.js (v18.x or higher)
2. MongoDB running locally on default port `27017`
3. Redis Server running locally on default port `6379`

**1. Clone & Install:**
```bash
# From the root of the repository
npm install
```
*(Because this is an npm workspace, `npm install` in the root will automatically install dependencies for both the `client` and `server` folders.)*

**2. Environment Variables:**
Create a `.env` file in the root of the repository (or inside `/server`):
```env
# Database connection string
MONGO_URI=mongodb://localhost:27017/chameleons

# Secret used to sign JWTs
JWT_SECRET=your_local_secret_here

# Backend API port
PORT=4001

# The URL where your frontend will run
CLIENT_URL=http://localhost:3001

# (Optional) Redis URL if not running on default port
# REDIS_URL=redis://localhost:6379
```

**3. Run the Application:**
```bash
# Start both client and server concurrently
npm run dev
```
- The backend API will start on `http://localhost:4001`
- The Vite frontend will start on `http://localhost:3001`

**Common Setup Errors**:
- *Redis Connection Error*: If the backend crashes immediately, ensure Redis is running. The Socket.IO Redis adapter requires an active connection on boot.
- *CORS Errors*: Ensure the `CLIENT_URL` in your `.env` exactly matches the URL where Vite runs the frontend (usually `http://localhost:3001` or `http://localhost:5173`).

### 6. Azure Deployment & Server Configuration

Based on the codebase (`safe_deploy.sh`), this application does **not** use managed Azure PaaS services (like Azure App Service or Azure Container Apps). Instead, it deploys directly to a raw Linux Virtual Machine (IP: `52.146.19.145`) which is likely an Azure VM. 

**CI/CD Pipeline**:
There is a GitHub Actions workflow (`.github/workflows/test.yml`) that runs `npm ci` and `npm test` automatically on pushes and PRs to `main`/`master`. However, it **does not** automatically deploy. 

Deployment is highly manual via the `safe_deploy.sh` script, which:
1. Builds the Vite React app locally.
2. Archives the project into a tarball.
3. Uploads it to the VM via `scp` using `sshpass` (with the hardcoded password).
4. Unpacks it, installs backend dependencies via `npm install`, and restarts the server using `pm2 restart chameleons-backend`.

**How to Rebuild a Production Database on Azure**:
If you wanted to migrate the local/VM-hosted MongoDB to a managed Azure database:
1. Go to the Azure Portal and create a new **Azure Cosmos DB for MongoDB** resource (RU or vCore based).
2. Once deployed, navigate to **Networking** in the Cosmos DB settings. Allow access from your Azure VM's IP address (or "Allow access from Azure services").
3. Navigate to **Connection String** and copy the Primary Connection String.
4. SSH into your VM: `ssh chameleons@52.146.19.145`
5. Edit the backend environment file (e.g., `nano ~/app/.env` or `nano ~/app/server/.env`).
6. Update `MONGO_URI` with the Cosmos DB connection string.
7. Restart the backend: `pm2 restart chameleons-backend`.

### 7. Gaps & Open Questions

To achieve full clarity, the following items require manual verification on the server/Azure portal:
1. **Static File Hosting**: The `safe_deploy.sh` script builds the client, but it does not specify what serves it. You will need to check the VM to see if Nginx, Apache, or another service is routing port 80/443 traffic to the `/client/dist` folder.
2. **Production Environment Variables**: The production `.env` values (like the real `JWT_SECRET`, the production `MONGO_URI`, and `REDIS_URL`) are entirely stored on the VM and excluded from source control. 
3. **Redis Architecture**: It is unclear if Redis is running locally on the VM alongside the Node app, or if it is a managed Azure Cache for Redis instance. You would need to check the production `.env` file on the VM to confirm.
