function handleTyping(io, socket) {
  const user = socket.data.user;
  if (!user) return;
  const userId = user.id;
  socket.on("typing:start", ({ conversationId }) => {
    if (!conversationId) return;
    socket.to(conversationId).emit("typing:update", {
      conversationId,
      userId,
      isTyping: true
    });
  });
  socket.on("typing:stop", ({ conversationId }) => {
    if (!conversationId) return;
    socket.to(conversationId).emit("typing:update", {
      conversationId,
      userId,
      isTyping: false
    });
  });
}
export {
  handleTyping
};
