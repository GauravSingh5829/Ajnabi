<div align="center">

<br />

# 👾 `Ajnabi`

### **meet a stranger. play a game. leave no trace 😉**

*An instant, ephemeral 1:1 & 5-person room chat and multiplayer mini-game arcade built with **React 19**, **Spring Boot 3**, **Netty-SocketIO**, **Redis**, and **Caddy**.*

🌐 **Live App:** [https://ajnabimeetup.vercel.app](https://ajnabimeetup.vercel.app)

<p>
  <img src="https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" alt="Java 17" />
  <img src="https://img.shields.io/badge/Spring_Boot-3.2.5-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white" alt="Spring Boot 3" />
  <img src="https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Socket.IO-Netty-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Netty Socket.IO" />
  <img src="https://img.shields.io/badge/Redis-Matchmaking-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
</p>

</div>

---

## 🎨 Paper Light & Arcade Dark

<table>
  <tr>
    <td align="center" width="50%">
      <strong>☀️ Paper Light Mode</strong><br /><br />
      <img src="./assets/preview-light.png" alt="Ajnabi Paper Light Mode" />
    </td>
    <td align="center" width="50%">
      <strong>🌙 Arcade Dark Mode</strong><br /><br />
      <img src="./assets/preview-dark.png" alt="Ajnabi Arcade Dark Mode" />
    </td>
  </tr>
</table>

---

## ✨ What's Special About Ajnabi

- **⚡ Zero-Friction 1:1 & 5-Person Crowd Rooms:**  
  No signups, no email, no profiles, no history. Pick a nickname, customize your pixel avatar, and jump straight into:
  - **🎯 Smart 1:1 Matchmaking** with real **Language**, **Distance** (`anywhere` / `near` / `far`), and **Vibe** matching (with automatic 6s/10s fallback so you never wait forever).
  - **🌀 5-Person Crowd Rooms** grouped by **Vibe** (`#gaming`, `#music`, `#tech`, etc.) or **Country**, complete with a live 5-seat stage.
- **👾 Custom Pixel Avatar Studio:**  
  Customize your creature's shape, color, eyes, mouth, hat, and cheeks—synced live with your 1:1 partner and Crowd Room members.
- **🎮 8 Built-In Live Multiplayer Games:**  
  Challenge your partner right inside the room without leaving the chat:
  - **♟️ Chess** *(3 Min Blitz, 10 Min Rapid, or Unlimited + Draw Offers)*
  - **❌⭕ Tic-Tac-Toe**
  - **🔴🟡 Connect 4**
  - **🟦 Dots & Boxes**
  - **⚡ Reaction Time Duel** *(randomized 2.0s–5.5s delay + automatic false-start disqualification)*
  - **🔢 Guess the Number** *(Hot & Cold — server-authoritative secret)*
  - **🪢 Tug of War** *(Tap / Spacebar Battle)*
  - **⌨️ Typing Speed Race** *(server-selected prompt + server-verified WPM)*
- **🔒 Ephemeral Privacy & Moderation:**  
  Zero database persistence—messages evaporate when you click `next →` or close the tab. Includes instant 10-minute `Block` 🛡️ and categorized Discord-backed `Report` 🚩 tools (with auto-block on abuse reports).

---

## 🏗️ Architecture Diagrams

### 🔌 System Architecture

```mermaid
flowchart LR
    Client["⚛️ React 19 + Vite UI\n(Vercel)"] <-->|"🔄 WSS / Socket.IO\n+ HTTPS REST"| Proxy["🛡️ Caddy Reverse Proxy\n(Single-Port Routing)"]
    Proxy -->|"/socket.io/*"| Netty["⚡ Spring Boot 3 + Netty-SocketIO\n(Port 3001)"]
    Proxy -->|"/api/* & /"| REST["🌐 Spring Web REST API\n(Port 3002)"]
    Netty <--> Redis[("🧠 Redis\nQueue & 10-Min Blocks")]
    REST --> Discord["📢 Discord Webhook\n(Moderation & Bug Reports)"]
```

### 🎲 Matchmaking & Server-Authoritative Game Flow

```mermaid
sequenceDiagram
    participant A as 👾 Player A
    participant S as ⚡ Spring + Netty Server
    participant R as 🧠 Redis
    participant B as 👾 Player B

    A->>S: find_match { lang, matchWith, vibes, country }
    S->>R: Scan waiting_queue + check blocks
    B->>S: find_match { lang, matchWith, vibes, country }
    S-->>A: match_found { roomId, partnerId }
    S-->>B: match_found { roomId, partnerId }
    A->>S: send_name { name, toon }
    S-->>B: receive_name { name, toon }
    A->>S: request_game ("guessnumber")
    S-->>B: game_requested ("guessnumber")
    B->>S: accept_game ("guessnumber")
    Note over S: 🔒 Server picks secret (1..100) & firstTurn
    S-->>A: game_start { firstTurn }
    S-->>B: game_start { firstTurn }
    A->>S: make_move { guess }
    S-->>A: receive_move { guess, hint, won }
    S-->>B: receive_move { guess, hint, won }
```

---

## 📁 Repository Structure

```text
Ajnabi/
├── 🖼️ assets/                               # README UI screenshots (Light & Dark)
├── ⚛️ frontend/                             # React 19 + Vite + Tailwind CSS client
│   ├── public/
│   │   ├── favicon.svg                      # Pixel creature favicon
│   │   └── og-image.jpg                     # OpenGraph / social preview banner
│   ├── src/
│   │   ├── components/
│   │   │   ├── games/                       # Chess, Connect4, TicTacToe, DotsBoxes,
│   │   │   │                                # GuessNumber, TugOfWar, TypingSpeed, ReactionBoard
│   │   │   ├── HeaderBar.jsx
│   │   │   ├── PixelPal.jsx                 # 16x17 customizable SVG pixel avatar
│   │   │   ├── PixelPalEditorModal.jsx      # Avatar customization studio
│   │   │   ├── RoamingToons.jsx             # Pure-CSS roaming lobby avatars
│   │   │   ├── SafetyModal.jsx
│   │   │   └── SwipeableMessage.jsx
│   │   ├── config/pageContent.js            # Privacy, Terms & About copy
│   │   └── views/
│   │       ├── LobbyScreen.jsx              # AJNABI.EXE portal & filters
│   │       ├── ChatInterface.jsx            # 1:1 room, 5-person room & game stage
│   │       └── StaticPage.jsx
│   ├── index.html                           # OpenGraph & Twitter Card meta tags
│   └── vercel.json                          # Security headers + SPA rewrites
│
└── ☕ backend-spring/                       # Java 17 + Spring Boot 3.2.5 + Netty-SocketIO
    ├── src/main/java/com/ajnabi/
    │   ├── AjnabiApplication.java
    │   ├── config/                          # AppConfig (CORS), SecurityHeadersFilter, SocketIOConfig
    │   ├── controller/                      # ReportController (rate-limited Discord reports)
    │   ├── model/                           # ActiveUser, ReactionState, ReportRequest
    │   ├── service/                         # SessionStateService, RateLimiterService, DiscordService
    │   └── socket/                          # SocketIOServerRunner, MatchmakingHandler,
    │                                        # GameHandler, MessagingHandler
    ├── src/main/resources/application.properties
    ├── Dockerfile                           # Multi-stage Java 17 + Redis + Caddy container
    ├── oracle-setup.sh                      # 24/7 Oracle Cloud VM setup script
    └── start.ps1                            # Windows local startup script
```

---

## 🚀 How Ajnabi Upgrades Over v1 (Guftaguu)

| Area | **v1 (Guftaguu)** | **Ajnabi (Current)** |
| :--- | :--- | :--- |
| **⚙️ Backend Stack** | Single-threaded Node.js + Express + `socket.io` | **Java 17 + Spring Boot 3 + Netty-SocketIO + Redis** in a self-contained Docker container with **Caddy** |
| **🎯 Matchmaking** | 1:1 global FIFO queue only | **1:1 scored matching** (Language, Distance, Vibes + smart fallback) **+ 5-person Crowd Rooms** (by Vibe or Country) |
| **🎮 Games** | 5 client-trusted games (`Tic-Tac-Toe`, `Connect 4`, `Dots & Boxes`, `Reaction Time`, `Chess`) | **8 games** (added `Guess the Number`, `Tug of War`, `Typing Speed Race`) with **server-authoritative anti-cheat** & auto-accept rematches |
| **🎨 Avatars & UI** | Multi-step dark-only screens, no avatars, native `alert()`/`confirm()` | Single-screen **Paper Light & Arcade Dark** portal, **Custom Pixel Avatar Studio** synced in all rooms, CSS roaming toons, toast & modal UI |
| **🛡️ Security** | Hardcoded secret key in code, no room-membership checks on game/room events, no rate limiting | Strict room authorization on **all** socket events, per-socket + IP rate limits, env-configured `APP_ADMIN_KEY`, `ALLOWED_ORIGINS` lock, CSP headers |
| **🚩 Moderation** | Basic report form without categories or user context | Categorized reports (`Bug Report`, `Harassment / Abuse`, `Spam`, `Feature Request`) with `roomId`/`partnerId` & auto-block on abuse |

---

## 🛠️ Run Locally

### 1. ☕ Start Redis & Spring Boot Backend
Make sure **Java 17** and **Redis** are running locally:
```bash
cd backend-spring
gradle bootRun
```
> Socket.IO listens on `:3001` and REST API on `:3002`.

### 2. ⚛️ Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in two browser tabs to test matchmaking, chat, and live games!

---

<div align="center">

**Built with ☕, WebSockets, and pixel-arcade energy.**  
*MIT License*

</div>
