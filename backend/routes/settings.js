import { Router } from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import {
  updateProfile,
  requestEmailChange,
  confirmEmailChange,
  changePassword,
  enable2FA,
  verify2FA,
  disable2FA,
  getNotificationPreferences,
  updateNotificationPreferences,
  muteConversation,
  getPrivacySettings,
  updatePrivacySettings,
  blockUser,
  unblockUser,
  getAppearanceSettings,
  updateAppearanceSettings,
  getDataSettings,
  updateDataSettings,
  getSessions,
  deleteSession,
  deleteOtherSessions,
  deactivateAccount,
  deleteAccount,
  exportChatHistory
} from "../controllers/settings.controller.js";
const router = Router();
router.patch("/profile", authMiddleware, updateProfile);
router.post("/email/request-change", authMiddleware, requestEmailChange);
router.get("/email/confirm-change", confirmEmailChange);
router.post("/email/confirm-change", confirmEmailChange);
router.patch("/password", authMiddleware, changePassword);
router.post("/2fa/enable", authMiddleware, enable2FA);
router.post("/2fa/verify", authMiddleware, verify2FA);
router.post("/2fa/disable", authMiddleware, disable2FA);
router.get("/notifications", authMiddleware, getNotificationPreferences);
router.patch("/notifications", authMiddleware, updateNotificationPreferences);
router.post("/notifications/mute", authMiddleware, muteConversation);
router.get("/privacy", authMiddleware, getPrivacySettings);
router.patch("/privacy", authMiddleware, updatePrivacySettings);
router.post("/privacy/block", authMiddleware, blockUser);
router.post("/privacy/unblock", authMiddleware, unblockUser);
router.get("/appearance", authMiddleware, getAppearanceSettings);
router.patch("/appearance", authMiddleware, updateAppearanceSettings);
router.get("/data", authMiddleware, getDataSettings);
router.patch("/data", authMiddleware, updateDataSettings);
router.get("/sessions", authMiddleware, getSessions);
router.delete("/sessions/:id", authMiddleware, deleteSession);
router.delete("/sessions", authMiddleware, deleteOtherSessions);
router.post("/deactivate", authMiddleware, deactivateAccount);
router.delete("/account", authMiddleware, deleteAccount);
router.get("/export", authMiddleware, exportChatHistory);
var settings_default = router;
export {
  settings_default as default
};
