import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import settingsRouter from "./settings.js";
import {
  registerUser,
  loginUser,
  getMe
} from "../controllers/auth.controller.js";
import {
  searchUsers
} from "../controllers/user.controller.js";
import {
  getConversations,
  createConversation,
  acceptConversation,
  updateParticipants,
  renameGroup
} from "../controllers/conversation.controller.js";
import {
  getMessages,
  markMessagesAsRead,
  getNotifications,
  markNotificationsAsRead,
  uploadFile
} from "../controllers/message.controller.js";
import rateLimit from "express-rate-limit";
import { upload } from "../middleware/upload.middleware.js";

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Max 15 attempts per 15 minutes
  message: {
    success: false,
    message: "Too many authentication attempts from this IP. Please try again after 15 minutes."
  },
  standardHeaders: true,
  legacyHeaders: false
});

const router = Router();
router.use("/settings", settingsRouter);
router.get("/auth/demo-accounts", (req, res) => {
  res.json({
    success: true,
    accounts: [
      {
        id: "usr-1",
        name: "Ada Lovelace",
        email: "ada@example.com",
        password: "password123",
        avatar: "/avatars/fox.webp",
        bio: "First computer programmer & mathematics enthusiast."
      },
      {
        id: "usr-2",
        name: "Alan Turing",
        email: "alan@example.com",
        password: "password123",
        avatar: "/avatars/tiger.webp",
        bio: "Pioneer in artificial intelligence and computer science."
      },
      {
        id: "usr-3",
        name: "Grace Hopper",
        email: "grace@example.com",
        password: "password123",
        avatar: "/avatars/panda.webp",
        bio: "Compiler inventor & distributed systems visionary."
      }
    ]
  });
});
router.post("/auth/register", authRateLimiter, registerUser);
router.post("/auth/login", authRateLimiter, loginUser);
router.get("/auth/me", authMiddleware, getMe);
router.get("/users", authMiddleware, searchUsers);
router.get("/conversations", authMiddleware, getConversations);
router.post("/conversations", authMiddleware, createConversation);
router.put("/conversations/:id/accept", authMiddleware, acceptConversation);
router.put("/conversations/:id/participants", authMiddleware, updateParticipants);
router.put("/conversations/:id/group-name", authMiddleware, renameGroup);
router.get("/messages/:conversationId", authMiddleware, getMessages);
router.post("/messages/:conversationId/read", authMiddleware, markMessagesAsRead);
router.get("/notifications", authMiddleware, getNotifications);
router.post("/notifications/read", authMiddleware, markNotificationsAsRead);
router.post("/upload", authMiddleware, upload.single("file"), uploadFile);
router.get("/call/ice-servers", authMiddleware, async (req, res) => {
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" }
  ];

  // Optional Metered.ca OpenRelay dynamic TURN credentials (free tier supports 4G/5G NAT traversal)
  if (process.env.METERED_DOMAIN && process.env.METERED_API_KEY) {
    try {
      const meteredUrl = `https://${process.env.METERED_DOMAIN}/api/v1/turn/credentials?apiKey=${encodeURIComponent(process.env.METERED_API_KEY)}`;
      const response = await fetch(meteredUrl);
      if (response.ok) {
        const dynamicServers = await response.json();
        if (Array.isArray(dynamicServers) && dynamicServers.length > 0) {
          return res.json({ success: true, iceServers: [...dynamicServers, ...iceServers], hasTurn: true });
        }
      }
    } catch (err) {
      console.warn("[ICE] Metered TURN fetch failed, falling back:", err.message);
    }
  }

  let hasTurn = false;
  if (process.env.TURN_URLS) {
    const turnUrls = process.env.TURN_URLS.split(",")
      .map((u) => u.trim())
      .filter(Boolean);
    if (turnUrls.length > 0) {
      const turnEntry = { urls: turnUrls };
      if (process.env.TURN_USERNAME) turnEntry.username = process.env.TURN_USERNAME;
      if (process.env.TURN_CREDENTIAL) turnEntry.credential = process.env.TURN_CREDENTIAL;
      iceServers.push(turnEntry);
      hasTurn = true;
    }
  }

  res.json({ success: true, iceServers, hasTurn });
});
var api_default = router;
export {
  api_default as default
};
