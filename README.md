# Ajnabi

### **meet a stranger. play a game. leave no trace 😉**

An instant, ephemeral 1:1 & 5-person room chat and multiplayer mini-game arcade built with **React 19**, **Spring Boot 3**, **Netty-SocketIO**, and **Redis**.

---

## Features

- **Zero-Friction Matchmaking:** No signups, no email, no profiles, no history. Pick a nickname and avatar and jump straight into a live 1:1 or 5-person room.
- **Custom Pixel Avatars:** Customize your pixel creature avatar in the lobby studio.
- **8 Built-In Live Multiplayer Games:**
  - **Chess** *(3 Min Blitz, 10 Min Rapid, or Unlimited + Draw Offers)*
  - **Connect 4**
  - **Tic-Tac-Toe**
  - **Dots & Boxes**
  - **Reaction Time Duel**
  - **Guess the Number** *(Hot & Cold)*
  - **Tug of War** *(Tap Battle)*
  - **Typing Speed Race**
- **Ephemeral Privacy:** Conversations are never persisted to a database and vanish when you leave or switch rooms.

---

## Run Locally

### 1. Start Redis & Spring Boot Backend
Make sure **Java 17** and **Redis** are running locally:
```bash
cd backend-spring
./gradlew bootRun
```
> Socket.IO listens on `:3001` and REST API on `:3002`.

### 2. Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in two browser tabs to test matchmaking, chat, and live games.
