import { create } from 'zustand';
import { io } from 'socket.io-client';
import { useAuthStore } from './authStore.js';
import { useChatStore } from './chatStore.js';
import { useUIStore } from './uiStore.js';
import { useCallStore } from './callStore.js';

const playChime = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    
    // Tone 1
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    gain1.gain.setValueAtTime(0, ctx.currentTime);
    gain1.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.3);
    
    // Tone 2
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
    gain2.gain.setValueAtTime(0, ctx.currentTime + 0.08);
    gain2.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.48);
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.08);
    osc2.stop(ctx.currentTime + 0.5);
  } catch (e) {
    console.error('Audio chime play error:', e);
  }
};

export const useSocketStore = create((set, get) => ({
  socket: null,
  isConnected: false,

  connectSocket: () => {
    const { token, isAuthenticated } = useAuthStore.getState();

    // Clean up any existing socket before reconnecting
    get().disconnectSocket();

    if (!isAuthenticated || !token) return;

    // Connect to the same port as backend (since it's a unified express app served on port 3000)
    // AI Studio maps all traffic onto "/" so connecting to window.location.origin is perfect!
    const socketInstance = io(window.location.origin, {
      auth: { token },
      transports: ['websocket'], // Prefer pure WebSockets
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    });

    socketInstance.on('connect', () => {
      console.log('🔌 Socket connected successfully:', socketInstance.id);
      set({ isConnected: true });

      // Automatically fetch online users list on connection
      socketInstance.emit('presence:get-active', (activeUserIds) => {
        useChatStore.getState().setOnlineUsers(activeUserIds);
      });

      // Synchronize state on reconnect/connect to recover any missed messages!
      const activeId = useChatStore.getState().activeConversationId;
      useChatStore.getState().fetchConversations();
      if (activeId) {
        // Re-join the conversation room
        socketInstance.emit('room:join', { conversationId: activeId });
        // Retrieve fresh messages
        useChatStore.getState().fetchMessages();
      }
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      set({ isConnected: false });
    });

    // --- CORE WS EVENT LISTENERS ---

    // Receive new messages
    socketInstance.on('message:new', ({ message, tempId }) => {
      useChatStore.getState().addMessage(message, tempId);
    });

    // Receive read receipt broadcasts
    socketInstance.on('message:read-receipt', ({ conversationId, userId }) => {
      // Re-fetch active messages to update checkmarks
      const activeId = useChatStore.getState().activeConversationId;
      if (activeId === conversationId) {
        useChatStore.getState().fetchMessages();
      }
    });

    // Receive live presence updates
    socketInstance.on('presence:update', ({ userId, status }) => {
      useChatStore.getState().updatePresence(userId, status);
    });

    // Receive typing indications
    socketInstance.on('typing:update', ({ conversationId, userId, isTyping }) => {
      useChatStore.getState().setTyping(conversationId, userId, isTyping);
    });

    // Receive live in-app notifications
    socketInstance.on('notification:new', (notification) => {
      const { notificationsEnabled, soundEnabled } = useUIStore.getState();
      if (!notificationsEnabled) return;
      if (soundEnabled) {
        playChime();
      }
      useChatStore.getState().addNotification(notification);
    });

    // Receive message unlock events
    socketInstance.on('message:unlocked', ({ id, conversationId, content, attachments }) => {
      useChatStore.getState().unlockMessage(id, conversationId, content, attachments);
    });

    // Receive live conversation updates (acceptance)
    socketInstance.on('conversation:updated', (updatedConv) => {
      useChatStore.getState().fetchConversations();
      const activeId = useChatStore.getState().activeConversationId;
      if (activeId === updatedConv.id) {
        useChatStore.getState().fetchMessages();
      }
    });

    // Receive live new conversation request
    socketInstance.on('conversation:new', (newConv) => {
      useChatStore.getState().fetchConversations();
    });

    // Receive live user profile/avatar updates
    socketInstance.on('user:profile-updated', ({ userId, name, avatar }) => {
      useChatStore.getState().updateParticipantProfile(userId, { name, avatar });
    });

    // Receive live message reaction updates
    socketInstance.on('message:reaction-updated', ({ conversationId, messageId, reactions, emoji, userId, userName }) => {
      if (reactions) {
        useChatStore.getState().updateMessageReactions(messageId, reactions);
      }
      window.dispatchEvent(new CustomEvent('message-reaction', {
        detail: { conversationId, messageId, reactions, emoji, userId, userName }
      }));
    });

    // --- CALL SIGNALING LISTENERS ---
    socketInstance.on('call:incoming', ({ conversationId, type, caller, fromUserId }) => {
      useCallStore.getState().receiveCall(conversationId, type, caller, fromUserId);
    });

    socketInstance.on('call:answered', ({ conversationId, signal, fromUserId }) => {
      useCallStore.getState().handleIncomingAnswer(signal);
    });

    socketInstance.on('call:signal', ({ conversationId, signal, fromUserId }) => {
      useCallStore.getState().handleSignal(signal);
    });

    socketInstance.on('call:declined', ({ conversationId, fromUserId }) => {
      useCallStore.getState().endCall(false);
    });

    socketInstance.on('call:ended', ({ conversationId, fromUserId }) => {
      useCallStore.getState().endCall(false);
    });

    set({ socket: socketInstance });
  },

  disconnectSocket: () => {
    const current = get().socket;
    if (current) {
      current.off();
      current.disconnect();
    }
    set({ socket: null, isConnected: false });
  },

  // --- EMIT ACTIONS ---

  emitSendMessage: (conversationId, content, attachments, tempId, unlockAt) => {
    const socket = get().socket;
    if (socket && get().isConnected) {
      socket.emit('message:send', { conversationId, content, attachments, tempId, unlockAt });
    }
  },

  emitTypingStart: (conversationId) => {
    const socket = get().socket;
    if (socket && get().isConnected) {
      socket.emit('typing:start', { conversationId });
    }
  },

  emitTypingStop: (conversationId) => {
    const socket = get().socket;
    if (socket && get().isConnected) {
      socket.emit('typing:stop', { conversationId });
    }
  },

  emitMarkAsRead: (conversationId) => {
    const socket = get().socket;
    if (socket && get().isConnected) {
      socket.emit('message:read', { conversationId });
    }
  },

  emitAcceptConversation: (conversationId) => {
    const socket = get().socket;
    if (socket && get().isConnected) {
      socket.emit('conversation:accept', { conversationId });
    }
  }
}));
