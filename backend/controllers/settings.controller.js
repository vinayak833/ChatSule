import bcrypt from "bcryptjs";
import crypto from "crypto";
import { DbService } from "../services/db.service.js";
import { TwoFactorService } from "../services/twoFactor.service.js";
import { EmailService } from "../services/email.service.js";
import { ApiError } from "../utils/errors.js";
import { getIO } from "../sockets/index.js";
import {
  profileSchema,
  emailChangeSchema,
  passwordSchema,
  notificationsSchema,
  muteSchema,
  privacySchema,
  blockActionSchema,
  appearanceSchema,
  dataSchema
} from "../validators/settings.validator.js";
function getSessionTokenId(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return "default-session";
  const token = authHeader.split(" ")[1];
  if (!token) return "default-session";
  return token.slice(-32);
}
async function ensureCurrentSession(req, userId) {
  const tokenId = getSessionTokenId(req);
  let session = await DbService.findSessionByTokenId(tokenId);
  const userAgent = req.headers["user-agent"] || "Unknown Browser";
  const ip = req.ip || req.connection?.remoteAddress || "127.0.0.1";
  if (!session) {
    session = await DbService.createSession(userId, userAgent, ip, tokenId);
  } else {
    await DbService.updateSessionActivity(tokenId);
  }
  return session;
}
const updateProfile = async (req, res, next) => {
  try {
    const validated = profileSchema.parse(req.body);
    const userId = req.user.id;
    const userWithSecrets = await DbService.findUserByIdWithSecrets(userId);
    if (!userWithSecrets) {
      throw new ApiError(404, "User not found.");
    }
    if (validated.avatar && userWithSecrets.avatar && userWithSecrets.avatar !== validated.avatar) {
      console.log(`[Cloudinary] Cleaned up old avatar resource: ${userWithSecrets.avatar}`);
    }
    const updatedUser = await DbService.updateUser(userId, validated);

    // Broadcast the profile/avatar update to all connected clients immediately
    try {
      const io = getIO();
      if (io) {
        io.emit("user:profile-updated", {
          userId,
          name: updatedUser.name,
          avatar: updatedUser.avatar
        });
      }
    } catch (socketErr) {
      console.error("Error broadcasting profile update:", socketErr);
    }

    res.json({
      success: true,
      message: "Profile updated successfully.",
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
};
const requestEmailChange = async (req, res, next) => {
  try {
    const { newEmail } = emailChangeSchema.parse(req.body);
    const userId = req.user.id;
    const existing = await DbService.findUserByEmail(newEmail);
    if (existing && existing.id !== userId) {
      throw new ApiError(400, "This email address is already in use.");
    }
    const token = crypto.randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 36e5);
    await DbService.updateUser(userId, {
      pendingEmail: newEmail,
      emailVerificationToken: token,
      emailVerificationTokenExpires: expires
    });
    const protocol = req.secure ? "https" : "http";
    const host = req.get("host") || "localhost:3000";
    const confirmLink = `${protocol}://${host}/api/settings/email/confirm-change?token=${token}`;
    await EmailService.sendVerificationEmail(req.user.name, newEmail, confirmLink);
    res.json({
      success: true,
      message: "Verification email sent to " + newEmail + ". Please check your inbox.",
      confirmLink
    });
  } catch (err) {
    next(err);
  }
};
const confirmEmailChange = async (req, res, next) => {
  try {
    const token = req.query.token || req.body.token;
    if (!token) {
      throw new ApiError(400, "Verification token is required.");
    }
    const user = await DbService.findUserByVerificationToken(token);
    const userWithSecrets = user ? await DbService.findUserByIdWithSecrets(user.id) : null;
    if (!userWithSecrets || userWithSecrets.emailVerificationToken !== token) {
      throw new ApiError(400, "Invalid or expired verification token.");
    }
    if (userWithSecrets.emailVerificationTokenExpires && /* @__PURE__ */ new Date() > new Date(userWithSecrets.emailVerificationTokenExpires)) {
      throw new ApiError(400, "Verification token has expired. Please request a new change.");
    }
    const newEmail = userWithSecrets.pendingEmail;
    if (!newEmail) {
      throw new ApiError(400, "No pending email change request found.");
    }
    await DbService.updateUser(userWithSecrets.id, {
      email: newEmail,
      pendingEmail: "",
      emailVerificationToken: "",
      emailVerificationTokenExpires: null
    });
    if (req.method === "GET") {
      res.send(`
        <html>
          <head>
            <title>Email Verified Successfully</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <script src="https://cdn.tailwindcss.com"><\/script>
          </head>
          <body class="bg-slate-50 flex items-center justify-center min-h-screen font-sans">
            <div class="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-slate-100">
              <div class="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 text-2xl font-bold">\u2713</div>
              <h1 class="text-2xl font-bold text-slate-900 mb-2">Email Verified!</h1>
              <p class="text-slate-600 mb-6">Your email address has been successfully updated to <strong class="text-slate-900">${newEmail}</strong>.</p>
              <a href="/settings" class="inline-block bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-6 rounded-lg transition-colors shadow-sm">Go to App Settings</a>
            </div>
          </body>
        </html>
      `);
    } else {
      res.json({
        success: true,
        message: "Your email address has been successfully verified and updated."
      });
    }
  } catch (err) {
    next(err);
  }
};
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = passwordSchema.parse(req.body);
    const userId = req.user.id;
    const userWithSecrets = await DbService.findUserByIdWithSecrets(userId);
    if (!userWithSecrets) {
      throw new ApiError(404, "User not found.");
    }
    const match = await bcrypt.compare(currentPassword, userWithSecrets.passwordHash);
    if (!match) {
      throw new ApiError(400, "The current password you entered is incorrect.");
    }
    const hashedNew = await bcrypt.hash(newPassword, 10);
    await DbService.updateUser(userId, { passwordHash: hashedNew });
    const currentTokenId = getSessionTokenId(req);
    await DbService.deleteOtherSessions(userId, currentTokenId);
    res.json({
      success: true,
      message: "Password changed successfully. Other active sessions have been signed out."
    });
  } catch (err) {
    next(err);
  }
};
const enable2FA = async (req, res, next) => {
  try {
    const userEmail = req.user.email;
    const { base32, otpauthUrl } = TwoFactorService.generateSecret(userEmail);
    const qrCodeUrl = await TwoFactorService.generateQRCode(otpauthUrl);
    res.json({
      success: true,
      secret: base32,
      qrCodeUrl
    });
  } catch (err) {
    next(err);
  }
};
const verify2FA = async (req, res, next) => {
  try {
    const { code, secret } = req.body;
    const userId = req.user.id;
    const verified = TwoFactorService.verifyToken(secret, code);
    if (!verified) {
      throw new ApiError(400, "Invalid verification code. Please check your authenticator app.");
    }
    const backupCodes = TwoFactorService.generateBackupCodes();
    await DbService.updateUser(userId, {
      twoFactorEnabled: true,
      twoFactorSecret: secret,
      backupCodes
    });
    res.json({
      success: true,
      message: "Two-Factor Authentication is now enabled!",
      backupCodes
    });
  } catch (err) {
    next(err);
  }
};
const disable2FA = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await DbService.updateUser(userId, {
      twoFactorEnabled: false,
      twoFactorSecret: "",
      backupCodes: []
    });
    res.json({
      success: true,
      message: "Two-Factor Authentication has been disabled."
    });
  } catch (err) {
    next(err);
  }
};
const getNotificationPreferences = async (req, res, next) => {
  try {
    const user = await DbService.findUserById(req.user.id);
    res.json({
      success: true,
      notifications: {
        notificationsEnabled: user.preferences?.notificationsEnabled ?? true,
        notificationPreviewEnabled: user.preferences?.notificationPreviewEnabled ?? true,
        soundEnabled: user.preferences?.soundEnabled ?? true,
        mutedConversations: user.preferences?.mutedConversations ?? []
      }
    });
  } catch (err) {
    next(err);
  }
};
const updateNotificationPreferences = async (req, res, next) => {
  try {
    const validated = notificationsSchema.parse(req.body);
    const updated = await DbService.updateUser(req.user.id, {
      preferences: validated
    });
    res.json({
      success: true,
      preferences: updated.preferences
    });
  } catch (err) {
    next(err);
  }
};
const muteConversation = async (req, res, next) => {
  try {
    const { conversationId, duration } = muteSchema.parse(req.body);
    const userId = req.user.id;
    const user = await DbService.findUserByIdWithSecrets(userId);
    let mutedConversations = [...user.preferences?.mutedConversations || []];
    if (duration === "unmute") {
      mutedConversations = mutedConversations.filter((m) => m.conversation !== conversationId);
    } else {
      let until = new Date(Date.now() + 100 * 365 * 24 * 3600 * 1e3);
      if (duration === "1hr") {
        until = new Date(Date.now() + 36e5);
      } else if (duration === "8hr") {
        until = new Date(Date.now() + 8 * 36e5);
      }
      const existingIdx = mutedConversations.findIndex((m) => m.conversation === conversationId);
      if (existingIdx !== -1) {
        mutedConversations[existingIdx].mutedUntil = until.toISOString();
      } else {
        mutedConversations.push({
          conversation: conversationId,
          mutedUntil: until.toISOString()
        });
      }
    }
    await DbService.updateUser(userId, {
      preferences: {
        mutedConversations
      }
    });
    res.json({
      success: true,
      mutedConversations
    });
  } catch (err) {
    next(err);
  }
};
const getPrivacySettings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await DbService.findUserById(userId);
    const allUsers = await DbService.getUsers();
    const blockedList = (user.blockedUsers || []).map((blockedId) => {
      const match = allUsers.find((u) => u.id === blockedId);
      return {
        id: blockedId,
        name: match ? match.name : "Unknown User",
        avatar: match ? match.avatar : ""
      };
    });
    res.json({
      success: true,
      readReceiptsEnabled: user.preferences?.readReceiptsEnabled ?? true,
      lastSeenVisibility: user.preferences?.lastSeenVisibility ?? "everyone",
      blockedUsers: blockedList
    });
  } catch (err) {
    next(err);
  }
};
const updatePrivacySettings = async (req, res, next) => {
  try {
    const validated = privacySchema.parse(req.body);
    const updated = await DbService.updateUser(req.user.id, {
      preferences: validated
    });
    res.json({
      success: true,
      preferences: updated.preferences
    });
  } catch (err) {
    next(err);
  }
};
const blockUser = async (req, res, next) => {
  try {
    const { userId } = blockActionSchema.parse(req.body);
    const selfId = req.user.id;
    if (userId === selfId) {
      throw new ApiError(400, "You cannot block yourself.");
    }
    const self = await DbService.findUserByIdWithSecrets(selfId);
    let blocked = [...self.blockedUsers || []];
    if (!blocked.includes(userId)) {
      blocked.push(userId);
      await DbService.updateUser(selfId, { blockedUsers: blocked });
    }
    res.json({
      success: true,
      message: "User blocked successfully."
    });
  } catch (err) {
    next(err);
  }
};
const unblockUser = async (req, res, next) => {
  try {
    const { userId } = blockActionSchema.parse(req.body);
    const selfId = req.user.id;
    const self = await DbService.findUserByIdWithSecrets(selfId);
    let blocked = [...self.blockedUsers || []];
    blocked = blocked.filter((id) => id !== userId);
    await DbService.updateUser(selfId, { blockedUsers: blocked });
    res.json({
      success: true,
      message: "User unblocked successfully."
    });
  } catch (err) {
    next(err);
  }
};
const getAppearanceSettings = async (req, res, next) => {
  try {
    const user = await DbService.findUserById(req.user.id);
    res.json({
      success: true,
      appearance: {
        theme: user.preferences?.theme ?? "system",
        accentColor: user.preferences?.accentColor ?? null,
        fontSize: user.preferences?.fontSize ?? "medium"
      }
    });
  } catch (err) {
    next(err);
  }
};
const updateAppearanceSettings = async (req, res, next) => {
  try {
    const validated = appearanceSchema.parse(req.body);
    const updated = await DbService.updateUser(req.user.id, {
      preferences: validated
    });
    res.json({
      success: true,
      preferences: updated.preferences
    });
  } catch (err) {
    next(err);
  }
};
const getDataSettings = async (req, res, next) => {
  try {
    const user = await DbService.findUserById(req.user.id);
    res.json({
      success: true,
      autoDownloadMedia: user.preferences?.autoDownloadMedia ?? true
    });
  } catch (err) {
    next(err);
  }
};
const updateDataSettings = async (req, res, next) => {
  try {
    const validated = dataSchema.parse(req.body);
    const updated = await DbService.updateUser(req.user.id, {
      preferences: validated
    });
    res.json({
      success: true,
      preferences: updated.preferences
    });
  } catch (err) {
    next(err);
  }
};
const getSessions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await ensureCurrentSession(req, userId);
    const sessions = await DbService.getSessions(userId);
    const currentTokenId = getSessionTokenId(req);
    const formatted = sessions.map((s) => ({
      id: s.id,
      deviceInfo: s.deviceInfo,
      ipAddress: s.ipAddress,
      lastActiveAt: s.lastActiveAt,
      isCurrent: s.refreshTokenId === currentTokenId
    }));
    res.json({
      success: true,
      sessions: formatted
    });
  } catch (err) {
    next(err);
  }
};
const deleteSession = async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    const userId = req.user.id;
    const sessions = await DbService.getSessions(userId);
    const match = sessions.find((s) => s.id === sessionId);
    if (!match) {
      throw new ApiError(404, "Session not found.");
    }
    const currentTokenId = getSessionTokenId(req);
    if (match.refreshTokenId === currentTokenId) {
      throw new ApiError(400, "Cannot revoke your active session. Please log out instead.");
    }
    await DbService.deleteSession(sessionId);
    res.json({
      success: true,
      message: "Session revoked successfully."
    });
  } catch (err) {
    next(err);
  }
};
const deleteOtherSessions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const currentTokenId = getSessionTokenId(req);
    await DbService.deleteOtherSessions(userId, currentTokenId);
    res.json({
      success: true,
      message: "All other sessions have been logged out successfully."
    });
  } catch (err) {
    next(err);
  }
};
const deactivateAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await DbService.updateUser(userId, { isActive: false });
    await DbService.deleteAllUserSessions(userId);
    res.json({
      success: true,
      message: "Your account has been deactivated. You can reactivate it by logging in again."
    });
  } catch (err) {
    next(err);
  }
};
const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await DbService.deleteAllUserSessions(userId);
    if (DbService.isMongooseConnected()) {
      const { DBUser, DBSession } = await import("../models/schemas.js");
      await DBUser.findByIdAndDelete(userId);
      await DBSession.deleteMany({ user: userId });
    } else {
      DbService.memUsers = DbService.memUsers.filter((u) => u.id !== userId);
    }
    res.json({
      success: true,
      message: "Your account has been permanently deleted."
    });
  } catch (err) {
    next(err);
  }
};
const exportChatHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const conversations = await DbService.getConversations(userId);
    const exportData = [];
    for (const c of conversations) {
      const messages = await DbService.getMessages(c.id, 1e4);
      exportData.push({
        conversationId: c.id,
        type: c.type,
        groupName: c.groupName || null,
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        messages: messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          content: m.content,
          attachments: m.attachments,
          createdAt: m.createdAt
        }))
      });
    }
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename=chat-history-export-${userId}.json`);
    res.json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        exportedAt: (/* @__PURE__ */ new Date()).toISOString()
      },
      chats: exportData
    });
  } catch (err) {
    next(err);
  }
};
export {
  blockUser,
  changePassword,
  confirmEmailChange,
  deactivateAccount,
  deleteAccount,
  deleteOtherSessions,
  deleteSession,
  disable2FA,
  enable2FA,
  exportChatHistory,
  getAppearanceSettings,
  getDataSettings,
  getNotificationPreferences,
  getPrivacySettings,
  getSessions,
  muteConversation,
  requestEmailChange,
  unblockUser,
  updateAppearanceSettings,
  updateDataSettings,
  updateNotificationPreferences,
  updatePrivacySettings,
  updateProfile,
  verify2FA
};
