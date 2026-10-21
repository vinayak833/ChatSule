import { DbService } from "../services/db.service.js";
import { connectedUsers } from "./presence.socket.js";
function handleChat(io, socket) {
  const user = socket.data.user;
  if (!user) return;
  const userId = user.id;
  socket.on("room:join", async ({ conversationId }) => {
    if (!conversationId) return;
    try {
      const conversation = await DbService.getConversationById(conversationId);
      if (!conversation) {
        socket.emit("error", { message: "Conversation not found." });
        return;
      }
      const isParticipant = conversation.participants.some((p) => {
        const pId = typeof p === "object" ? (p._id?.toString() || p.id) : p?.toString();
        return pId === userId;
      });
      if (!isParticipant) {
        socket.emit("error", { message: "Unauthorized: You are not a participant in this conversation." });
        return;
      }
      socket.join(conversationId);
      console.log(`👤 User ${user.name} (${userId}) joined room: ${conversationId}`);
      const userWithSecrets = await DbService.findUserByIdWithSecrets(userId);
      const readReceiptsEnabled = userWithSecrets?.preferences?.readReceiptsEnabled !== false;
      DbService.markMessagesAsRead(conversationId, userId).then((updatedIds) => {
        if (updatedIds.length > 0 && readReceiptsEnabled) {
          io.to(conversationId).emit("message:read-receipt", {
            conversationId,
            userId,
            readBy: userId
          });
        }
      });
    } catch (err) {
      console.error("Error joining room:", err);
      socket.emit("error", { message: "Failed to join room." });
    }
  });
  socket.on("room:leave", ({ conversationId }) => {
    if (!conversationId) return;
    socket.leave(conversationId);
    console.log(`\u{1F464} User ${user.name} (${userId}) left room: ${conversationId}`);
  });
  socket.on("conversation:accept", async ({ conversationId }) => {
    try {
      if (!conversationId) return;
      const conversation = await DbService.getConversationById(conversationId);
      if (!conversation) return;
      const isParticipant = conversation.participants.some((p) => {
        const pId = typeof p === "object" ? p.id : p;
        return pId === userId;
      });
      if (!isParticipant) return;
      const updated = await DbService.acceptConversation(conversationId);
      if (updated) {
        io.to(conversationId).emit("conversation:updated", updated);
        for (const p of updated.participants) {
          const pId = typeof p === "object" ? p.id : p;
          io.to(`user:${pId}`).emit("conversation:updated", updated);
        }
      }
    } catch (err) {
      console.error("Error accepting conversation over socket:", err);
    }
  });
  socket.on("message:send", async ({ conversationId, content, attachments, tempId, unlockAt }) => {
    try {
      if (!conversationId) return;
      if (content && content.length > 2e3) {
        socket.emit("error", { message: "Message content is too long." });
        return;
      }
      const conversation = await DbService.getConversationById(conversationId);
      if (!conversation) {
        socket.emit("error", { message: "Conversation not found." });
        return;
      }
      if (conversation.type === "direct") {
        if (conversation.status === "pending") {
          socket.emit("error", { message: "You cannot send messages until the chat request is accepted." });
          return;
        }
        const otherParticipantId = conversation.participants.find((p) => {
          const pId = typeof p === "object" ? p.id : p;
          return pId !== userId;
        });
        const otherId = typeof otherParticipantId === "object" ? otherParticipantId.id : otherParticipantId;
        if (otherId) {
          const senderUser = await DbService.findUserByIdWithSecrets(userId);
          const senderBlocked = senderUser?.blockedUsers || [];
          if (senderBlocked.includes(otherId)) {
            socket.emit("error", { message: "You have blocked this user. Unblock them to send a message." });
            return;
          }
          const receiverUser = await DbService.findUserByIdWithSecrets(otherId);
          const receiverBlocked = receiverUser?.blockedUsers || [];
          if (receiverBlocked.includes(userId)) {
            socket.emit("error", { message: "You cannot send messages to this user because you have been blocked." });
            return;
          }
        }
      }
      const message = await DbService.createMessage(conversationId, userId, content, attachments, unlockAt);
      const isLocked = message.unlockAt && new Date() < new Date(message.unlockAt);

      if (isLocked) {
        // Securely broadcast separate payloads to each participant
        for (const pId of conversation.participants) {
          const pUserId = typeof pId === "object" ? pId.id.toString() : pId.toString();
          const sanitizedMsg = DbService.sanitizeMessage(message, pUserId);
          const pSockets = connectedUsers.get(pUserId);
          if (pSockets) {
            for (const sId of pSockets) {
              io.to(sId).emit("message:new", {
                message: sanitizedMsg,
                tempId
              });
            }
          }
        }

        // Schedule real-time unlock notification
        const unlockDate = new Date(message.unlockAt);
        const delay = unlockDate.getTime() - Date.now();
        if (delay > 0) {
          setTimeout(async () => {
            const currentMsg = await DbService.getMessageById(message.id);
            if (currentMsg) {
              io.to(conversationId).emit("message:unlocked", {
                id: message.id,
                conversationId,
                content: currentMsg.content,
                attachments: currentMsg.attachments,
                createdAt: currentMsg.createdAt,
                senderId: currentMsg.senderId,
                unlockAt: currentMsg.unlockAt
              });
            }
          }, delay);
        }
      } else {
        io.to(conversationId).emit("message:new", {
          message,
          tempId
        });
      }

      if (conversation) {
        const roomSockets = io.sockets.adapter.rooms.get(conversationId) || /* @__PURE__ */ new Set();
        for (const pId of conversation.participants) {
          const pUserId = typeof pId === "object" ? pId.id : pId;
          if (pUserId === userId) continue;
          const pSockets = connectedUsers.get(pUserId) || /* @__PURE__ */ new Set();
          let inRoom = false;
          for (const sId of pSockets) {
            if (roomSockets.has(sId)) {
              inRoom = true;
              break;
            }
          }
          if (!inRoom) {
            const notifPayload = {
              messageId: message.id,
              conversationId,
              senderName: user.name,
              text: isLocked ? "[Locked Message]" : (content || "Sent an attachment")
            };
            const notif = await DbService.createNotification(pUserId, "message", notifPayload);
            for (const sId of pSockets) {
              io.to(sId).emit("notification:new", notif);
            }
          }
        }
      }
    } catch (err) {
      console.error("Error handling message:send:", err);
      socket.emit("error", { message: "Failed to send message." });
    }
  });
  socket.on("message:read", async ({ conversationId }) => {
    if (!conversationId) return;
    try {
      const userWithSecrets = await DbService.findUserByIdWithSecrets(userId);
      const readReceiptsEnabled = userWithSecrets?.preferences?.readReceiptsEnabled !== false;
      await DbService.markMessagesAsRead(conversationId, userId);
      if (readReceiptsEnabled) {
        io.to(conversationId).emit("message:read-receipt", {
          conversationId,
          userId
        });
      }
    } catch (err) {
      console.error("Error marking messages read:", err);
    }
  });
  socket.on("message:reaction", async ({ conversationId, messageId, emoji, userId, userName }) => {
    if (!conversationId || !messageId || !emoji) return;
    try {
      const updatedReactions = await DbService.toggleMessageReaction(messageId, userId, userName, emoji);
      io.to(conversationId).emit("message:reaction-updated", {
        conversationId,
        messageId,
        reactions: updatedReactions,
        emoji,
        userId,
        userName
      });

      // Also ensure all conversation participants receive the update in their user rooms
      const conversation = await DbService.getConversationById(conversationId);
      if (conversation && conversation.participants) {
        for (const p of conversation.participants) {
          const pId = typeof p === "object" ? p.id : p;
          io.to(`user:${pId}`).emit("message:reaction-updated", {
            conversationId,
            messageId,
            reactions: updatedReactions,
            emoji,
            userId,
            userName
          });
        }
      }
    } catch (err) {
      console.error("Error processing message reaction:", err);
    }
  });

  // Call Signaling Handlers
  socket.on("call:start", ({ conversationId, type, targetUserId, caller }) => {
    socket.to(`user:${targetUserId}`).emit("call:incoming", {
      conversationId,
      type,
      caller,
      fromUserId: userId
    });
  });

  socket.on("call:accepted", ({ conversationId, targetUserId, signal }) => {
    socket.to(`user:${targetUserId}`).emit("call:answered", {
      conversationId,
      signal,
      fromUserId: userId
    });
  });

  socket.on("call:signal", ({ conversationId, targetUserId, signal }) => {
    socket.to(`user:${targetUserId}`).emit("call:signal", {
      conversationId,
      signal,
      fromUserId: userId
    });
  });

  socket.on("call:rejected", ({ conversationId, targetUserId }) => {
    socket.to(`user:${targetUserId}`).emit("call:declined", {
      conversationId,
      fromUserId: userId
    });
  });

  socket.on("call:ended", ({ conversationId, targetUserId }) => {
    socket.to(`user:${targetUserId}`).emit("call:ended", {
      conversationId,
      fromUserId: userId
    });
  });
}
export {
  handleChat
};
