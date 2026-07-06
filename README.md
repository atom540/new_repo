# Containment Protocol — v3

Real-time 3v3 hidden-role game. Human Ops vs Alien Cell.

## What changed from v1

**Stack**
- Backend unchanged in kind (Node + Express + Socket.IO) — this has to stay
  server-authoritative so hidden roles can't be read from client source.
- Frontend fully rebuilt: React + Vite + Tailwind + Framer Motion, replacing
  the vanilla JS/HTML/CSS client. Same visual identity (dark ops/incident
  terminal, IBM Plex Mono/Sans, cyan-vs-acid-green team colors), rebuilt as
  real components with animation, a live scanline overlay, and layout that
  holds up better on mobile.

**Gameplay fixes**
1. **No public/global chat anymore.** There is no room-wide "Comms" channel.
2. **1v1 battle chat**: while a round is active, each paired-up player can
   message *only* their current opponent. The channel closes the instant
   the round resolves (`Room.pairPartner` is cleared at that exact moment —
   see `resolveRound()`).
3. **Team-only recap chat**: after a round resolves, players get a chat
   channel scoped to their *current* team only (Human Ops or Alien Cell —
   recomputed each round since Infect/Vaccinate can flip someone's team).
   It's live for the discussion window, then a new one opens next round.
4. **Thief.** Identity Theft steals a non-Doctor target's **entire ability
   kit** — both abilities, each still usable exactly once, resolving in the
   correct step of the combat order as if the Thief were the source role.
   Stealing from a **Doctor always fails outright** — the Thief gets
   nothing, with a log line telling them why. A Thief who already holds a
   stolen kit gains nothing from stealing again until it's spent. See
   `gameEngine.js` (`stolen_abilities`, `actionMatches`, `consumeAbility`).
5. **Concurrent rooms.** Any number of games can run at once. One player
   creates a room and gets a short shareable code; others join with that
   code. A room auto-starts the instant its 6th seat fills, and is delisted
   from the joinable registry at that point.
6. **Discussion phase is timed.** After a round resolves, the team-recap
   chat window runs for up to 60 seconds. It can end early once a
   **majority** of currently connected players (more than half) mark
   themselves ready — it no longer requires everyone.

## Run it locally

```bash
npm install
npm run build:client   # builds client/dist (Vite)
npm start              # serves client/dist + runs the Socket.IO server
```
Open `http://localhost:3000` in 6 tabs/devices. In one tab click **Create
Room** to get a 5-character code; join that code from the other 5 tabs via
**Join Room**. The 6th join auto-starts the game. (You can run several
6-player games at once with different codes.)

### Frontend dev mode (hot reload)
```bash
# terminal 1
npm start
# terminal 2
cd client && npm install && npm run dev
```
Vite runs on `http://localhost:5173` and proxies Socket.IO to the server on
port 3000 (see `client/vite.config.js`).

## Project layout
```
containment-protocol/
  server/
    gameEngine.js   pure game rules — matchmaking, combat resolution, Thief logic
    Room.js         one game's lifecycle: lobby, rounds, timers, chat scoping
    index.js        Express + Socket.IO wiring, room registry (create/join by code)
  client/
    src/
      App.jsx              socket wiring + phase routing
      components/          Lobby, Dossier, SeatsGrid, Pairing, IncidentLog,
                            Discussion, Results, Header, Scanlines, TimerRing
    vite.config.js, tailwind.config.js
```

## Still simplified
- In-memory only — a server restart drops any games in progress.
- No reconnect-to-same-seat once a game has started (lobby-phase disconnects
  do free the seat for someone else, though).
- Fixed 3v3 (`SIDE_SIZE` in `server/Room.js`).

## Deploying
Any Node host works (Render, Fly.io, Railway, a VPS with `pm2`). Run
`npm run build:client` as part of your build step, then `npm start`. Behind
a reverse proxy, make sure `Upgrade`/`Connection` headers pass through for
the Socket.IO handshake.
