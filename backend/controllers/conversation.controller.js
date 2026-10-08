import { DbService } from "../services/db.service.js";
import { ApiError } from "../utils/errors.js";
import { getIO } from "../sockets/index.js";
const getConversations = async (req, res, next) => {
  try {
    const conversations = await DbService.getConversations(req.user.id);
    const sanitizedConversations = conversations.map((c) => DbService.sanitizeConversation(c, req.user.id));
    res.json({
      success: true,
      conversations: sanitizedConversations
    });
  } catch (err) {
    next(err);
  }
};
const createConversation = async (req, res, next) => {
  try {
    const { type, participants, groupName } = req.body;
    if (!type || !participants || !Array.isArray(participants)) {
      throw new ApiError(400, "Invalid conversation payload.");
    }
    const allParticipants = Array.from(/* @__PURE__ */ new Set([...participants, req.user.id]));
    if (type === "direct") {
      if (allParticipants.length !== 2) {
        throw new ApiError(400, "Direct chat must have exactly 2 participants.");
      }
      const existingList = await DbService.getConversations(req.user.id);
      const existingDirect = existingList.find(
        (c) => c.type === "direct" && c.participants.some((p) => p.id === participants[0])
      );
      if (existingDirect) {
        return res.json({
          success: true,
          conversation: existingDirect
        });
      }
    }
    const initialStatus = type === "direct" ? "pending" : "accepted";
    const conversation = await DbService.createConversation(
      type,
      allParticipants,
      groupName,
      req.user.id,
      initialStatus,
      req.user.id
    );

    // Broadcast the new conversation/pending request immediately to all target participants
    try {
      const io = getIO();
      if (io) {
        allParticipants.forEach((pId) => {
          if (String(pId) !== String(req.user.id)) {
            io.to(`user:${pId}`).emit("conversation:new", conversation);
          }
        });
      }
    } catch (socketErr) {
      console.error("Error broadcasting new conversation:", socketErr);
    }

    res.status(201).json({
      success: true,
      conversation
    });
  } catch (err) {
    next(err);
  }
};
const acceptConversation = async (req, res, next) => {
  try {
    const conversationId = req.params.id;
    const conversation = await DbService.getConversationById(conversationId);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.");
    }
    const isParticipant = conversation.participants.some((p) => p.id === req.user.id || p === req.user.id);
    if (!isParticipant) {
      throw new ApiError(403, "You are not a participant in this conversation.");
    }
    const updated = await DbService.acceptConversation(conversationId);
    res.json({
      success: true,
      conversation: updated
    });
  } catch (err) {
    next(err);
  }
};
const updateParticipants = async (req, res, next) => {
  try {
    const { participants } = req.body;
    const conversationId = req.params.id;
    if (!participants || !Array.isArray(participants)) {
      throw new ApiError(400, "Participants array is required.");
    }
    const conversation = await DbService.getConversationById(conversationId);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.");
    }
    if (conversation.type !== "group") {
      throw new ApiError(400, "Cannot manage participants on direct chats.");
    }
    await DbService.updateConversationParticipants(conversationId, participants);
    const updated = await DbService.getConversationById(conversationId);
    res.json({
      success: true,
      conversation: updated
    });
  } catch (err) {
    next(err);
  }
};
const renameGroup = async (req, res, next) => {
  try {
    const { groupName } = req.body;
    const conversationId = req.params.id;
    if (!groupName) {
      throw new ApiError(400, "Group name is required.");
    }
    const conversation = await DbService.getConversationById(conversationId);
    if (!conversation) {
      throw new ApiError(404, "Conversation not found.");
    }
    if (conversation.type !== "group") {
      throw new ApiError(400, "Cannot rename direct chats.");
    }
    await DbService.updateConversationGroupName(conversationId, groupName);
    const updated = await DbService.getConversationById(conversationId);
    res.json({
      success: true,
      conversation: updated
    });
  } catch (err) {
    next(err);
  }
};
export {
  acceptConversation,
  createConversation,
  getConversations,
  renameGroup,
  updateParticipants
};
