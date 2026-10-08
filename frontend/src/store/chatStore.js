import { create } from 'zustand';
import { useAuthStore } from './authStore.js';
import { useSocketStore } from './socketStore.js';

export const useChatStore = create((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  onlineUsers: [],
  typingUsers: {},
  notifications: [],
  isConversationsLoading: false,
  isMessagesLoading: false,
  hasMoreMessages: true,

  // Actions
  fetchConversations: async () => {
    set({ isConversationsLoading: true });
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch('/api/conversations', { headers });
      const data = await res.json();
      if (res.ok && data.success) {
        set({ conversations: data.conversations });
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      set({ isConversationsLoading: false });
    }
  },

  selectConversation: (id) => {
    set({ activeConversationId: id, messages: [], hasMoreMessages: true });
    if (id) {
      get().fetchMessages();
      get().markMessagesAsRead(id);
    }
  },

  fetchMessages: async (beforeTimestamp) => {
    const activeId = get().activeConversationId;
    if (!activeId) return;

    set({ isMessagesLoading: true });
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      let url = `/api/messages/${activeId}?limit=30`;
      if (beforeTimestamp) {
        url += `&before=${encodeURIComponent(beforeTimestamp)}`;
      }

      const res = await fetch(url, { headers });
      const data = await res.json();

      if (res.ok && data.success) {
        const fetched = data.messages;
        if (beforeTimestamp) {
          // Prepend earlier messages
          set((state) => ({
            messages: [...fetched, ...state.messages],
            hasMoreMessages: fetched.length === 30
          }));
        } else {
          // New conversation selection
          set({
            messages: fetched,
            hasMoreMessages: fetched.length === 30
          });
        }
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  addMessage: (message, tempId) => {
    const activeId = get().activeConversationId;
    const currentUserId = useAuthStore.getState().user?.id;

    // Only append to active message window if it belongs to current conversation
    if (activeId === message.conversationId) {
      set((state) => {
        let updatedMessages = [...state.messages];

        // Optimistic UI reconciliation: If tempId matches, replace the temp message
        if (tempId) {
          const idx = updatedMessages.findIndex((m) => m.id === tempId);
          if (idx !== -1) {
            updatedMessages[idx] = message;
            return { messages: updatedMessages };
          }
        }

        // Avoid duplicates
        if (updatedMessages.some((m) => m.id === message.id)) {
          return {};
        }

        return { messages: [...updatedMessages, message] };
      });

      // If sender is not self, mark as read immediately in the active chat
      if (message.senderId !== currentUserId) {
        get().markMessagesAsRead(activeId);
      }
    }

    // Update lastMessage inside the conversation item in sidebar
    set((state) => {
      const updatedConversations = state.conversations.map((c) => {
        if (c.id === message.conversationId) {
          return {
            ...c,
            lastMessage: {
              text: message.content || 'Sent an attachment',
              senderId: message.senderId,
              createdAt: message.createdAt
            }
          };
        }
        return c;
      });

      // Sort with latest conversation at top
      updatedConversations.sort((a, b) => {
        const aTime = new Date(a.lastMessage?.createdAt || a.createdAt).getTime();
        const bTime = new Date(b.lastMessage?.createdAt || b.createdAt).getTime();
        return bTime - aTime;
      });

      return { conversations: updatedConversations };
    });
  },

  setOnlineUsers: (users) => {
    set({ onlineUsers: users });
  },

  updatePresence: (userId, status) => {
    set((state) => {
      const activeOnline = new Set(state.onlineUsers);
      if (status === 'online') {
        activeOnline.add(userId);
      } else {
        activeOnline.delete(userId);
      }
      return { onlineUsers: Array.from(activeOnline) };
    });
  },

  setTyping: (conversationId, userId, isTyping) => {
    set((state) => {
      const current = { ...state.typingUsers };
      const list = current[conversationId] || [];

      if (isTyping) {
        if (!list.includes(userId)) {
          current[conversationId] = [...list, userId];
        }
      } else {
        current[conversationId] = list.filter((id) => id !== userId);
      }

      return { typingUsers: current };
    });
  },

  addNotification: (notification) => {
    const activeId = get().activeConversationId;
    // Don't show toast if user is already actively reading that exact conversation
    if (activeId === notification.payload.conversationId) return;

    set((state) => {
      // Avoid duplicate toasts
      if (state.notifications.some((n) => n.id === notification.id)) return {};
      return { notifications: [notification, ...state.notifications] };
    });
  },

  clearNotifications: async () => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      await fetch('/api/notifications/read', { method: 'POST', headers });
      set({ notifications: [] });
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  },

  markMessagesAsRead: async (conversationId) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      await fetch(`/api/messages/${conversationId}/read`, {
        method: 'POST',
        headers
      });
    } catch (err) {
      console.error('Error marking messages as read:', err);
    }
  },

  updateMessageReactions: (messageId, reactions) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId ? { ...m, reactions } : m
      )
    }));
  },

  createDirectConversation: async (targetUserId) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ type: 'direct', participants: [targetUserId] })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await get().fetchConversations();
        return data.conversation.id;
      }
    } catch (err) {
      console.error('Error creating direct chat:', err);
    }
    return null;
  },

  createGroupConversation: async (name, participantIds) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          type: 'group',
          participants: participantIds,
          groupName: name
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await get().fetchConversations();
        return data.conversation.id;
      }
    } catch (err) {
      console.error('Error creating group chat:', err);
    }
    return null;
  },

  updateGroupParticipants: async (conversationId, participants) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch(`/api/conversations/${conversationId}/participants`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ participants })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await get().fetchConversations();
      }
    } catch (err) {
      console.error('Error updating participants:', err);
    }
  },

  renameGroup: async (conversationId, name) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch(`/api/conversations/${conversationId}/group-name`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ groupName: name })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await get().fetchConversations();
      }
    } catch (err) {
      console.error('Error renaming group:', err);
    }
  },

  unlockMessage: (messageId, conversationId, content, attachments) => {
    // 1. Update in messages array if active
    const activeId = get().activeConversationId;
    if (activeId === conversationId) {
      set((state) => {
        const updated = state.messages.map((m) => {
          if (m.id === messageId) {
            return {
              ...m,
              content,
              attachments,
              isLocked: false
            };
          }
          return m;
        });
        return { messages: updated };
      });
    }

    // 2. Update lastMessage inside the conversation item in sidebar
    set((state) => {
      const updatedConversations = state.conversations.map((c) => {
        if (c.id === conversationId && c.lastMessage) {
          return {
            ...c,
            lastMessage: {
              ...c.lastMessage,
              text: content || 'Sent an attachment',
              isLocked: false
            }
          };
        }
        return c;
      });
      return { conversations: updatedConversations };
    });
  },

  updateParticipantProfile: (userId, updates) => {
    set((state) => {
      const updatedConversations = state.conversations.map((c) => {
        const hasParticipant = c.participants.some((p) => p.id === userId);
        if (hasParticipant) {
          const updatedParticipants = c.participants.map((p) => {
            if (p.id === userId) {
              return { ...p, ...updates };
            }
            return p;
          });
          return { ...c, participants: updatedParticipants };
        }
        return c;
      });
      return { conversations: updatedConversations };
    });
  },

  acceptConversationRequest: async (conversationId) => {
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch(`/api/conversations/${conversationId}/accept`, {
        method: 'PUT',
        headers
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await get().fetchConversations();
        // Emit socket accept event to let other participants know immediately
        useSocketStore.getState().emitAcceptConversation(conversationId);
      }
    } catch (err) {
      console.error('Error accepting conversation request:', err);
    }
  }
}));
