import { io } from "socket.io-client";

// In dev, Vite proxies /socket.io to the Node server (see vite.config.js).
// In production this is served from the same origin as the built client.
export const socket = io();
