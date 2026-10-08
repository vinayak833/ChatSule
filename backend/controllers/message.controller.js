import { DbService } from "../services/db.service.js";
import { ApiError } from "../utils/errors.js";
const getMessages = async (req, res, next) => {
  try {
    const conversationId = req.params.conversationId;
    const limit = parseInt(req.query.limit || "30", 10);
    const before = req.query.before;
    const messages = await DbService.getMessages(conversationId, limit, before);
    const sanitizedMessages = messages.map((m) => DbService.sanitizeMessage(m, req.user.id));
    res.json({
      success: true,
      messages: sanitizedMessages
    });
  } catch (err) {
    next(err);
  }
};
const markMessagesAsRead = async (req, res, next) => {
  try {
    const conversationId = req.params.conversationId;
    const readIds = await DbService.markMessagesAsRead(conversationId, req.user.id);
    res.json({
      success: true,
      readIds
    });
  } catch (err) {
    next(err);
  }
};
const getNotifications = async (req, res, next) => {
  try {
    const notifications = await DbService.getNotifications(req.user.id);
    res.json({
      success: true,
      notifications
    });
  } catch (err) {
    next(err);
  }
};
const markNotificationsAsRead = async (req, res, next) => {
  try {
    await DbService.markNotificationsAsRead(req.user.id);
    res.json({
      success: true,
      message: "All notifications marked as read."
    });
  } catch (err) {
    next(err);
  }
};
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "No file uploaded.");
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    const fileType = req.file.mimetype.startsWith("image/") ? "image" : "file";
    res.json({
      success: true,
      url: fileUrl,
      name: req.file.originalname,
      fileType: fileType
    });
  } catch (err) {
    next(err);
  }
};
export {
  getMessages,
  getNotifications,
  markMessagesAsRead,
  markNotificationsAsRead,
  uploadFile
};
