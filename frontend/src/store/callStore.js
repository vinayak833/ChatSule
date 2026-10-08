import { create } from "zustand";
import { useSocketStore } from "./socketStore.js";
import { useAuthStore } from "./authStore.js";

// Helper to generate elegant ringtone frequencies using Web Audio API
let ringToneInterval = null;
let outgoingToneInterval = null;
let ringAudioContext = null;

const startIncomingRingtone = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ringAudioContext = new AudioContext();

    const playRingCycle = () => {
      // Ring is normally 2 seconds of sound, 4 seconds of silence
      const osc1 = ringAudioContext.createOscillator();
      const osc2 = ringAudioContext.createOscillator();
      const gain = ringAudioContext.createGain();

      osc1.type = "sine";
      osc2.type = "sine";
      
      // Dual frequencies standard in modern phone systems (440Hz + 480Hz)
      osc1.frequency.setValueAtTime(440, ringAudioContext.currentTime);
      osc2.frequency.setValueAtTime(480, ringAudioContext.currentTime);

      gain.gain.setValueAtTime(0, ringAudioContext.currentTime);
      gain.gain.linearRampToValueAtTime(0.15, ringAudioContext.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ringAudioContext.currentTime + 1.8);
      gain.gain.exponentialRampToValueAtTime(0.001, ringAudioContext.currentTime + 2.0);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ringAudioContext.destination);

      osc1.start();
      osc2.start();

      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
        } catch (e) {}
      }, 2100);
    };

    playRingCycle();
    ringToneInterval = setInterval(playRingCycle, 4000);
  } catch (err) {
    console.error("Failed to play incoming ringtone:", err);
  }
};

const stopIncomingRingtone = () => {
  if (ringToneInterval) {
    clearInterval(ringToneInterval);
    ringToneInterval = null;
  }
  if (ringAudioContext) {
    try {
      ringAudioContext.close();
    } catch (e) {}
    ringAudioContext = null;
  }
};

const startOutgoingRingtone = () => {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ringAudioContext = new AudioContext();

    const playOutgoingCycle = () => {
      // US Ringback tone: 440Hz + 480Hz, 1.5s on, 3s off
      const osc1 = ringAudioContext.createOscillator();
      const osc2 = ringAudioContext.createOscillator();
      const gain = ringAudioContext.createGain();

      osc1.type = "sine";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(440, ringAudioContext.currentTime);
      osc2.frequency.setValueAtTime(480, ringAudioContext.currentTime);

      gain.gain.setValueAtTime(0, ringAudioContext.currentTime);
      gain.gain.linearRampToValueAtTime(0.08, ringAudioContext.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ringAudioContext.currentTime + 1.4);
      gain.gain.exponentialRampToValueAtTime(0.001, ringAudioContext.currentTime + 1.5);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ringAudioContext.destination);

      osc1.start();
      osc2.start();

      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
        } catch (e) {}
      }, 1600);
    };

    playOutgoingCycle();
    outgoingToneInterval = setInterval(playOutgoingCycle, 4000);
  } catch (err) {
    console.error("Failed to play outgoing ringtone:", err);
  }
};

const stopOutgoingRingtone = () => {
  if (outgoingToneInterval) {
    clearInterval(outgoingToneInterval);
    outgoingToneInterval = null;
  }
  if (ringAudioContext) {
    try {
      ringAudioContext.close();
    } catch (e) {}
    ringAudioContext = null;
  }
};

const iceServers = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun3.l.google.com:19302" },
  { urls: "stun:stun4.l.google.com:19302" }
];

let callDurationInterval = null;

const startDurationTimer = (set, get) => {
  if (callDurationInterval) {
    clearInterval(callDurationInterval);
  }
  set({ callDuration: 0 });
  callDurationInterval = setInterval(() => {
    set({ callDuration: get().callDuration + 1 });
  }, 1000);
};

const stopDurationTimer = () => {
  if (callDurationInterval) {
    clearInterval(callDurationInterval);
    callDurationInterval = null;
  }
};

export const useCallStore = create((set, get) => {
  let peerConnectionObj = null;
  let pendingCandidates = [];

  return {
    callState: "idle", // 'idle' | 'ringing_incoming' | 'ringing_outgoing' | 'connected' | 'ended'
    callType: null, // 'voice' | 'video'
    activeConversationId: null,
    targetUserId: null,
    caller: null, // { id, name, avatar }
    receiver: null, // { id, name, avatar }
    isMuted: false,
    isCameraOff: false,
    connectionStatus: "Idle", // "Connecting...", "Ringing...", "Connected", "Ended"
    errorMessage: null,
    localStream: null,
    remoteStream: null,
    callDuration: 0,

    getPeerConnection: () => peerConnectionObj,

    initiateCall: async (conversationId, type, targetUser) => {
      set({
        callState: "ringing_outgoing",
        callType: type,
        activeConversationId: conversationId,
        targetUserId: targetUser.id,
        receiver: targetUser,
        caller: useAuthStore.getState().user,
        isMuted: false,
        isCameraOff: false,
        connectionStatus: "Calling...",
        errorMessage: null,
        localStream: null,
        remoteStream: null,
        callDuration: 0
      });

      startOutgoingRingtone();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: type === "video" ? { facingMode: "user" } : false
        });
        set({ localStream: stream, connectionStatus: "Ringing..." });

        const socket = useSocketStore.getState().socket;
        const isConnected = useSocketStore.getState().isConnected;
        if (socket && isConnected) {
          socket.emit("call:start", {
            conversationId,
            type,
            targetUserId: targetUser.id,
            caller: useAuthStore.getState().user
          });
        }
      } catch (err) {
        console.error("Failed to get local media stream:", err);
        set({
          errorMessage: "Microphone or Camera access is blocked. Please enable permissions to place calls.",
          connectionStatus: "Failed"
        });
        stopOutgoingRingtone();
        setTimeout(() => get().endCall(false), 4000);
      }
    },

    receiveCall: (conversationId, type, caller, targetUserId) => {
      // If already in a call, ignore incoming calls
      if (get().callState !== "idle") {
        const socket = useSocketStore.getState().socket;
        if (socket) {
          socket.emit("call:rejected", { conversationId, targetUserId: caller.id });
        }
        return;
      }

      set({
        callState: "ringing_incoming",
        callType: type,
        activeConversationId: conversationId,
        targetUserId: caller.id,
        caller: caller,
        receiver: useAuthStore.getState().user,
        isMuted: false,
        isCameraOff: false,
        connectionStatus: "Incoming Call",
        errorMessage: null,
        localStream: null,
        remoteStream: null,
        callDuration: 0
      });

      startIncomingRingtone();
    },

    acceptCall: async () => {
      stopIncomingRingtone();
      set({ connectionStatus: "Connecting..." });

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: get().callType === "video" ? { facingMode: "user" } : false
        });
        set({ localStream: stream });

        // Initialize peer connection as the receiver (answers call)
        const pc = new RTCPeerConnection({ iceServers });
        peerConnectionObj = pc;

        // Add local tracks
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });

        // Set up track handler
        pc.ontrack = (event) => {
          if (event.streams && event.streams[0]) {
            set({ remoteStream: event.streams[0], connectionStatus: "Connected" });
          }
        };

        // Set up ICE candidate handler
        pc.onicecandidate = (event) => {
          if (event.candidate) {
            const socket = useSocketStore.getState().socket;
            if (socket) {
              socket.emit("call:signal", {
                conversationId: get().activeConversationId,
                targetUserId: get().targetUserId,
                signal: { candidate: event.candidate }
              });
            }
          }
        };

        // Create SDP Offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        // Emit accepted event with offer
        const socket = useSocketStore.getState().socket;
        if (socket) {
          socket.emit("call:accepted", {
            conversationId: get().activeConversationId,
            targetUserId: get().targetUserId,
            signal: { sdp: pc.localDescription }
          });
        }

        set({ callState: "connected" });
        startDurationTimer(set, get);
      } catch (err) {
        console.error("Error accepting call:", err);
        set({
          errorMessage: "Failed to connect to media sources.",
          connectionStatus: "Failed"
        });
        setTimeout(() => get().endCall(true), 4000);
      }
    },

    rejectCall: () => {
      stopIncomingRingtone();
      const socket = useSocketStore.getState().socket;
      if (socket && get().targetUserId) {
        socket.emit("call:rejected", {
          conversationId: get().activeConversationId,
          targetUserId: get().targetUserId
        });
      }
      get().resetCallState();
    },

    handleIncomingAnswer: async (signal) => {
      stopOutgoingRingtone();
      set({ connectionStatus: "Connecting..." });

      try {
        // Create PeerConnection on the initiator side
        const pc = new RTCPeerConnection({ iceServers });
        peerConnectionObj = pc;

        // Add local tracks
        const localStream = get().localStream;
        if (localStream) {
          localStream.getTracks().forEach((track) => {
            pc.addTrack(track, localStream);
          });
        }

        // Set up track handler
        pc.ontrack = (event) => {
          if (event.streams && event.streams[0]) {
            set({ remoteStream: event.streams[0], connectionStatus: "Connected" });
          }
        };

        // Set up ICE candidate handler
        pc.onicecandidate = (event) => {
          if (event.candidate) {
            const socket = useSocketStore.getState().socket;
            if (socket) {
              socket.emit("call:signal", {
                conversationId: get().activeConversationId,
                targetUserId: get().targetUserId,
                signal: { candidate: event.candidate }
              });
            }
          }
        };

        // Set remote description from the answers SDP
        if (signal.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));

          if (pendingCandidates.length > 0) {
            for (const cand of pendingCandidates) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch (e) {
                console.warn("Error adding queued ICE candidate:", e);
              }
            }
            pendingCandidates = [];
          }

          // Create answer
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);

          // Send answer back
          const socket = useSocketStore.getState().socket;
          if (socket) {
            socket.emit("call:signal", {
              conversationId: get().activeConversationId,
              targetUserId: get().targetUserId,
              signal: { sdp: pc.localDescription }
            });
          }
        }

        set({ callState: "connected" });
        startDurationTimer(set, get);
      } catch (err) {
        console.error("Error setting up initiator connection:", err);
        set({ errorMessage: "Failed to establish real-time connection." });
        setTimeout(() => get().endCall(true), 4000);
      }
    },

    handleSignal: async (signal) => {
      const pc = peerConnectionObj;
      if (!pc) return;

      try {
        if (signal.sdp) {
          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          if (pendingCandidates.length > 0) {
            for (const cand of pendingCandidates) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch (e) {
                console.warn("Error adding queued ICE candidate:", e);
              }
            }
            pendingCandidates = [];
          }
        } else if (signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            pendingCandidates.push(signal.candidate);
          }
        }
      } catch (err) {
        console.error("Error handling signal:", err);
      }
    },

    toggleMute: () => {
      const localStream = get().localStream;
      if (localStream) {
        const audioTracks = localStream.getAudioTracks();
        audioTracks.forEach((track) => {
          track.enabled = !track.enabled;
        });
        set({ isMuted: !get().isMuted });
      }
    },

    toggleCamera: () => {
      const localStream = get().localStream;
      if (localStream && get().callType === "video") {
        const videoTracks = localStream.getVideoTracks();
        videoTracks.forEach((track) => {
          track.enabled = !track.enabled;
        });
        set({ isCameraOff: !get().isCameraOff });
      }
    },

    endCall: (emitEvent = true) => {
      stopIncomingRingtone();
      stopOutgoingRingtone();

      // Log call history to the chat
      try {
        const currentUser = useAuthStore.getState().user;
        const state = get().callState;
        const isCaller = get().caller?.id === currentUser?.id;
        const activeConversationId = get().activeConversationId;

        if (isCaller && activeConversationId && state !== "idle") {
          const callTypeLabel = get().callType === "video" ? "Video Call" : "Voice Call";
          const durationSec = get().callDuration;
          
          let logMessage = "";
          if (state === "connected") {
            const mins = Math.floor(durationSec / 60);
            const secs = durationSec % 60;
            const durationStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
            logMessage = `📞 ${callTypeLabel} ended (${durationStr})`;
          } else {
            logMessage = `📞 Missed ${callTypeLabel}`;
          }

          if (logMessage) {
            const socketStore = useSocketStore.getState();
            const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            socketStore.emitSendMessage(activeConversationId, logMessage, [], tempId);
          }
        }
      } catch (err) {
        console.error("Failed to log call to history:", err);
      }

      if (emitEvent) {
        const socket = useSocketStore.getState().socket;
        if (socket && get().targetUserId) {
          socket.emit("call:ended", {
            conversationId: get().activeConversationId,
            targetUserId: get().targetUserId
          });
        }
      }

      get().resetCallState();
    },

    resetCallState: () => {
      stopDurationTimer();

      // Stop all tracks in local stream
      const localStream = get().localStream;
      if (localStream) {
        try {
          localStream.getTracks().forEach((track) => track.stop());
        } catch (e) {}
      }

      // Stop all tracks in remote stream
      const remoteStream = get().remoteStream;
      if (remoteStream) {
        try {
          remoteStream.getTracks().forEach((track) => track.stop());
        } catch (e) {}
      }

      // Close Peer Connection
      if (peerConnectionObj) {
        try {
          peerConnectionObj.close();
        } catch (e) {}
        peerConnectionObj = null;
      }
      pendingCandidates = [];

      set({
        callState: "idle",
        callType: null,
        activeConversationId: null,
        targetUserId: null,
        caller: null,
        receiver: null,
        isMuted: false,
        isCameraOff: false,
        connectionStatus: "Idle",
        errorMessage: null,
        localStream: null,
        remoteStream: null,
        callDuration: 0
      });
    }
  };
});
