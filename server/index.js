const path = require("path");
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { Room, SIDE_SIZE, generateCode } = require("./Room");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Built React client (Vite) — see client/README for the build step.
app.use(express.static(path.join(__dirname, "..", "client", "dist")));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/socket.io")) return next();
  res.sendFile(path.join(__dirname, "..", "client", "dist", "index.html"));
});

const NEEDED_PLAYERS = SIDE_SIZE * 2; // 6 for a 3v3 game

// Any number of rooms can exist at once now, each addressed by a short
// human-typeable code. socketToRoom lets every other handler (actions,
// chat, disconnect) find "my room" in O(1) without the client having to
// keep re-sending its code on every message.
const roomsByCode = new Map(); // code -> Room
const socketToRoom = new Map(); // socket.id -> Room

function registerRoom(hostSocketId) {
  const room = new Room(io, hostSocketId);
  // Astronomically unlikely to collide (32^5 codes), but guard anyway.
  while (roomsByCode.has(room.code)) room.code = generateCode();
  roomsByCode.set(room.code, room);
  return room;
}

function lobbyChannel(room) {
  return room.id + "-lobby";
}

function broadcastQueue(room) {
  io.in(lobbyChannel(room)).emit("queue_update", {
    waiting: room.players.length,
    needed: NEEDED_PLAYERS,
    code: room.code,
  });
}

function joinRoom(socket, room, name) {
  room.addPlayer(socket, name);
  socketToRoom.set(socket.id, room);
  socket.join(lobbyChannel(room));

  socket.emit("room_joined", {
    code: room.code,
    isHost: room.hostSocketId === socket.id,
    waiting: room.players.length,
    needed: NEEDED_PLAYERS,
  });
  broadcastQueue(room);

  if (room.isFull) {
    roomsByCode.delete(room.code); // no longer joinable once it's running
    room.start();
  }
}

io.on("connection", (socket) => {
  socket.emit("hello", { needed: NEEDED_PLAYERS });

  socket.on("create_room", (data) => {
    if (socketToRoom.has(socket.id)) return;
    const name = (data && data.name ? String(data.name) : "").slice(0, 24);
    const room = registerRoom(socket.id);
    joinRoom(socket, room, name);
  });

  socket.on("join_room", (data) => {
    if (socketToRoom.has(socket.id)) return;
    const name = (data && data.name ? String(data.name) : "").slice(0, 24);
    const code = (data && data.code ? String(data.code) : "").trim().toUpperCase();
    const room = roomsByCode.get(code);

    if (!room) return socket.emit("room_error", { message: `No open room with code ${code || "(blank)"}.` });
    if (room.phase !== "lobby") return socket.emit("room_error", { message: "That incident has already started." });
    if (room.isFull) return socket.emit("room_error", { message: "That room is already full." });

    joinRoom(socket, room, name);
  });

  socket.on("submit_action", (data) => {
    const room = socketToRoom.get(socket.id);
    if (room) room.submitAction(socket.id, data && data.actionKey !== undefined ? data.actionKey : null);
  });

  socket.on("ready_next_round", () => {
    const room = socketToRoom.get(socket.id);
    if (room) room.playerReady(socket.id);
  });

  // Scoped chat only — there is no public/global chat channel.
  socket.on("battle_chat", (data) => {
    const room = socketToRoom.get(socket.id);
    if (room) room.addBattleChat(socket.id, data && data.text);
  });

  socket.on("team_chat", (data) => {
    const room = socketToRoom.get(socket.id);
    if (room) room.addTeamChat(socket.id, data && data.text);
  });

  socket.on("disconnect", () => {
    const room = socketToRoom.get(socket.id);
    if (!room) return;
    socketToRoom.delete(socket.id);
    room.handleDisconnect(socket.id);

    if (room.phase === "lobby") {
      if (room.players.length === 0) {
        roomsByCode.delete(room.code);
      } else {
        broadcastQueue(room);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Containment Protocol server listening on http://localhost:${PORT}`);
});
