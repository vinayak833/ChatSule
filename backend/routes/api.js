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
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150",
        bio: "First computer programmer & mathematics enthusiast."
      },
      {
        id: "usr-2",
        name: "Alan Turing",
        email: "alan@example.com",
        password: "password123",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150",
        bio: "Pioneer in artificial intelligence and computer science."
      },
      {
        id: "usr-3",
        name: "Grace Hopper",
        email: "grace@example.com",
        password: "password123",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150",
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
var api_default = router;
export {
  api_default as default
};
