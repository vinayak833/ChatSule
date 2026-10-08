import { DbService } from "../services/db.service.js";
const connectedUsers = /* @__PURE__ */ new Map();
function handlePresence(io, socket) {
  const user = socket.data.user;
  if (!user) return;
  const userId = user.id;
  if (!connectedUsers.has(userId)) {
    connectedUsers.set(userId, /* @__PURE__ */ new Set());
  }
  connectedUsers.get(userId).add(socket.id);
  if (connectedUsers.get(userId).size === 1) {
    DbService.updateUserStatus(userId, "online").then(() => {
      DbService.findUserByIdWithSecrets(userId).then((userWithSecrets) => {
        const visibility = userWithSecrets?.preferences?.lastSeenVisibility || "everyone";
        if (visibility === "nobody") return;
        const payload = {
          userId,
          status: "online",
          lastSeen: (/* @__PURE__ */ new Date()).toISOString()
        };
        if (visibility === "contacts") {
          DbService.getConversations(userId).then((conversations) => {
            const contactIds = /* @__PURE__ */ new Set();
            for (const c of conversations) {
              for (const p of c.participants) {
                const pId = typeof p === "object" ? p.id : p;
                if (pId !== userId) contactIds.add(pId);
              }
            }
            for (const contactId of contactIds) {
              const pSockets = connectedUsers.get(contactId);
              if (pSockets) {
                for (const sId of pSockets) {
                  io.to(sId).emit("presence:update", payload);
                }
              }
            }
          });
        } else {
          io.emit("presence:update", payload);
        }
      });
    });
  }
  socket.on("presence:get-active", (callback) => {
    callback(Array.from(connectedUsers.keys()));
  });
  socket.on("disconnect", () => {
    const sockets = connectedUsers.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        connectedUsers.delete(userId);
        const lastSeen = (/* @__PURE__ */ new Date()).toISOString();
        DbService.updateUserStatus(userId, "offline").then(() => {
          DbService.findUserByIdWithSecrets(userId).then((userWithSecrets) => {
            const visibility = userWithSecrets?.preferences?.lastSeenVisibility || "everyone";
            if (visibility === "nobody") return;
            const payload = {
              userId,
              status: "offline",
              lastSeen
            };
            if (visibility === "contacts") {
              DbService.getConversations(userId).then((conversations) => {
                const contactIds = /* @__PURE__ */ new Set();
                for (const c of conversations) {
                  for (const p of c.participants) {
                    const pId = typeof p === "object" ? p.id : p;
                    if (pId !== userId) contactIds.add(pId);
                  }
                }
                for (const contactId of contactIds) {
                  const pSockets = connectedUsers.get(contactId);
                  if (pSockets) {
                    for (const sId of pSockets) {
                      io.to(sId).emit("presence:update", payload);
                    }
                  }
                }
              });
            } else {
              io.emit("presence:update", payload);
            }
          });
        });
      }
    }
  });
}
export {
  connectedUsers,
  handlePresence
};
