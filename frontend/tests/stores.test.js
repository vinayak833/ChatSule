import { describe, it, expect, beforeEach, vi } from "vitest";

// Polyfill localStorage for Node test runner
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(global, "localStorage", {
  value: localStorageMock,
  writable: true
});

// Mock global.fetch to prevent Node relative URL resolution errors
global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ success: true, messages: [], conversations: [] })
});

// Import stores after polyfills
const { useAuthStore } = await import("../src/store/authStore.js");
const { useChatStore } = await import("../src/store/chatStore.js");
const { useUIStore } = await import("../src/store/uiStore.js");
const { useCallStore } = await import("../src/store/callStore.js");

describe("Frontend Zustand Store Unit Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null
    });
    useChatStore.setState({
      conversations: [],
      activeConversationId: null,
      messages: [],
      isMessagesLoading: false
    });
  });

  describe("useAuthStore", () => {
    it("should provide empty auth header when no token exists", () => {
      const header = useAuthStore.getState().getAuthHeader();
      expect(header).toEqual({});
    });

    it("should provide Bearer auth header when token is stored", () => {
      useAuthStore.setState({ token: "jwt-test-token" });
      const header = useAuthStore.getState().getAuthHeader();
      expect(header).toEqual({ Authorization: "Bearer jwt-test-token" });
    });

    it("should update user profile in store with partial updates", () => {
      useAuthStore.setState({
        user: { id: "u-1", name: "Original Name", bio: "Hello" },
        isAuthenticated: true
      });

      useAuthStore.getState().updateUserInStore({ name: "Updated Name" });
      expect(useAuthStore.getState().user.name).toBe("Updated Name");
      expect(useAuthStore.getState().user.bio).toBe("Hello");
    });

    it("should reset state and remove token upon logout", () => {
      localStorage.setItem("chat_token", "sample-token");
      useAuthStore.setState({
        user: { id: "u-1", name: "User" },
        token: "sample-token",
        isAuthenticated: true
      });

      useAuthStore.getState().logout();
      expect(useAuthStore.getState().user).toBeNull();
      expect(useAuthStore.getState().token).toBeNull();
      expect(useAuthStore.getState().isAuthenticated).toBe(false);
      expect(localStorage.getItem("chat_token")).toBeNull();
    });
  });

  describe("useChatStore", () => {
    it("should update activeConversationId on selection", () => {
      useChatStore.getState().selectConversation("conv-123");
      expect(useChatStore.getState().activeConversationId).toBe("conv-123");
      expect(useChatStore.getState().messages).toEqual([]);
    });

    it("should append incoming message to active conversation", () => {
      useChatStore.setState({ activeConversationId: "conv-1" });

      const newMsg = {
        id: "m-1",
        conversationId: "conv-1",
        senderId: "u-2",
        content: "Hello from peer"
      };

      useChatStore.getState().addMessage(newMsg);
      expect(useChatStore.getState().messages).toHaveLength(1);
      expect(useChatStore.getState().messages[0].content).toBe("Hello from peer");
    });

    it("should reconcile optimistic temporary message ID with confirmed server message", () => {
      useChatStore.setState({
        activeConversationId: "conv-1",
        messages: [
          { id: "temp-999", conversationId: "conv-1", content: "Sending...", status: "pending" }
        ]
      });

      const confirmedMsg = {
        id: "msg-real-123",
        conversationId: "conv-1",
        content: "Delivered content",
        status: "sent"
      };

      useChatStore.getState().addMessage(confirmedMsg, "temp-999");
      const currentMessages = useChatStore.getState().messages;
      expect(currentMessages).toHaveLength(1);
      expect(currentMessages[0].id).toBe("msg-real-123");
      expect(currentMessages[0].content).toBe("Delivered content");
    });

    it("should ignore messages belonging to other inactive conversations", () => {
      useChatStore.setState({
        activeConversationId: "conv-1",
        messages: []
      });

      useChatStore.getState().addMessage({
        id: "m-other",
        conversationId: "conv-999",
        content: "Message for someone else"
      });

      expect(useChatStore.getState().messages).toHaveLength(0);
    });
  });

  describe("useUIStore", () => {
    it("should toggle pinned conversations cleanly", () => {
      useUIStore.getState().togglePinConversation("conv-1");
      expect(useUIStore.getState().pinnedConversationIds).toContain("conv-1");

      useUIStore.getState().togglePinConversation("conv-1");
      expect(useUIStore.getState().pinnedConversationIds).not.toContain("conv-1");
    });
  });

  describe("useCallStore", () => {
    it("should queue early ICE candidates before peerConnection exists and flush on incoming answer", async () => {
      const addedCandidates = [];
      const mockTracks = [{ kind: "audio", id: "aud-1", readyState: "live", stop: vi.fn() }, { kind: "video", id: "vid-1", readyState: "live", stop: vi.fn() }];
      const createdPc = {
        remoteDescription: null,
        localDescription: { type: "answer", sdp: "mock-answer" },
        addTrack: vi.fn(),
        addTransceiver: vi.fn(),
        setRemoteDescription: vi.fn(async (desc) => {
          createdPc.remoteDescription = desc;
        }),
        createAnswer: vi.fn(async () => ({ type: "answer", sdp: "mock-answer" })),
        setLocalDescription: vi.fn(async () => {}),
        addIceCandidate: vi.fn(async (cand) => {
          addedCandidates.push(cand);
        }),
        close: vi.fn()
      };

      global.RTCPeerConnection = vi.fn(function () { return createdPc; });
      global.RTCSessionDescription = vi.fn(function (d) { return d; });
      global.RTCIceCandidate = vi.fn(function (c) { return c; });

      useCallStore.setState({
        callState: "ringing_outgoing",
        callType: "video",
        activeConversationId: "conv-1",
        targetUserId: "usr-2",
        localStream: { getTracks: () => mockTracks, getVideoTracks: () => [mockTracks[1]] }
      });

      await useCallStore.getState().handleSignal({ candidate: { candidate: "candidate:early-1" } });
      expect(addedCandidates).toHaveLength(0);

      await useCallStore.getState().handleIncomingAnswer({ sdp: { type: "offer", sdp: "mock-offer" } });
      expect(addedCandidates).toHaveLength(1);
      expect(addedCandidates[0]).toEqual({ candidate: "candidate:early-1" });

      useCallStore.getState().resetCallState();
    });
  });
});
