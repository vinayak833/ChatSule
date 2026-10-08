import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { DbService } from "../services/db.service.js";
import { handlePresence } from "./presence.socket.js";
import { handleTyping } from "./typing.socket.js";
import { handleChat } from "./chat.socket.js";
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-chat-key";
let ioInstance = null;
function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      // Dynamic routing fallback, safe for preview proxying
      methods: ["GET", "POST"],
      credentials: true
    },
    pingTimeout: 6e4,
    pingInterval: 25e3
  });
  ioInstance = io;
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        return next(new Error("Authentication failed: No token provided."));
      }
      let decoded;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (err) {
        return next(new Error("Authentication failed: Invalid or expired token."));
      }
      const user = await DbService.findUserById(decoded.id);
      if (!user) {
        return next(new Error("Authentication failed: User does not exist."));
      }
      socket.data.user = user;
      next();
    } catch (err) {
      console.error("Socket Authentication Error:", err.message);
      next(new Error("Internal server error during authentication."));
    }
  });
  io.on("connection", (socket) => {
    console.log(`\u{1F50C} Socket connected: ${socket.id} (User: ${socket.data.user.name})`);
    socket.join(`user:${socket.data.user.id}`);
    handlePresence(io, socket);
    handleTyping(io, socket);
    handleChat(io, socket);
    socket.on("error", (err) => {
      console.error(`Socket error for client ${socket.id}:`, err);
    });
    socket.on("disconnect", () => {
      console.log(`\u{1F50C} Socket disconnected: ${socket.id} (User: ${socket.data.user.name})`);
    });
  });
  return io;
}
function getIO() {
  return ioInstance;
}
export {
  initSocketServer,
  getIO
};
