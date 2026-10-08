import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useChatStore } from "../store/chatStore.js";
import { useSocketStore } from "../store/socketStore.js";
import { useCallStore } from "../store/callStore.js";
import {
  Send,
  Paperclip,
  Settings,
  Check,
  CheckCheck,
  CheckSquare,
  Loader2,
  File,
  Image as ImageIcon,
  X,
  UserPlus,
  Trash2,
  ExternalLink,
  Mic,
  Smile,
  CornerUpLeft,
  Edit3,
  Pin,
  Play,
  Pause,
  Search,
  Trash,
  Lock,
  ArrowLeft,
  Phone,
  Video,
  PhoneMissed,
  PhoneCall
} from "lucide-react";

function MessageCountdown({ unlockAt }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const diff = new Date(unlockAt) - Date.now();
      if (diff <= 0) {
        setTimeLeft("Unlocked");
        return;
      }
      const secs = Math.floor((diff / 1000) % 60);
      const mins = Math.floor((diff / 1000 / 60) % 60);
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));

      const parts = [];
      if (days > 0) parts.push(`${days}d`);
      if (hours > 0) parts.push(`${hours}h`);
      if (mins > 0) parts.push(`${mins}m`);
      parts.push(`${secs}s`);
      setTimeLeft(parts.join(" "));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [unlockAt]);

  return (
    <span className="font-mono text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 animate-pulse">
      {timeLeft}
    </span>
  );
}

export default function ChatWindow() {
  const { user } = useAuthStore();
  const {
    activeConversationId,
    conversations,
    messages,
    fetchMessages,
    isMessagesLoading,
    hasMoreMessages,
    typingUsers,
    onlineUsers,
    updateGroupParticipants,
    renameGroup,
    acceptConversationRequest,
    selectConversation
  } = useChatStore();
  const {
    emitSendMessage,
    emitTypingStart,
    emitTypingStop,
    emitMarkAsRead,
    socket,
    isConnected
  } = useSocketStore();
  const initiateCall = useCallStore((state) => state.initiateCall);
  const [inputText, setInputText] = useState("");
  const [unlockTime, setUnlockTime] = useState("");
  const [showLockPicker, setShowLockPicker] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newParticipantId, setNewParticipantId] = useState("");
  const [nonParticipants, setNonParticipants] = useState([]);
  const [editGroupName, setEditGroupName] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [lightboxImage, setLightboxImage] = useState(null);
  const [pinnedMsgIds, setPinnedMsgIds] = useState([]);
  const [msgReactions, setMsgReactions] = useState({});
  const [deletedMsgIds, setDeletedMsgIds] = useState({});
  const [editedContents, setEditedContents] = useState({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const recordingTimerRef = useRef(null);
  const [playingVoiceId, setPlayingVoiceId] = useState(null);
  const [voicePlaybackProgress, setVoicePlaybackProgress] = useState({});
  const playbackTimerRef = useRef(null);
  const [activeReactionPickerId, setActiveReactionPickerId] = useState(null);
  const [selectedMessageActionsId, setSelectedMessageActionsId] = useState(null);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messageContainerRef = useRef(null);
  const activeConversation = conversations.find((c) => c.id === activeConversationId);

  useEffect(() => {
    const handleReactionEvent = (e) => {
      const { conversationId, messageId, reactions, emoji, userId, userName } = e.detail;
      if (conversationId === activeConversationId) {
        setMsgReactions((prev) => {
          const current = { ...prev };
          if (reactions) {
            current[messageId] = reactions;
          } else {
            const reactionsList = [...(current[messageId] || [])];
            const existingIdx = reactionsList.findIndex((r) => r.userId === userId && r.emoji === emoji);
            if (existingIdx > -1) {
              reactionsList.splice(existingIdx, 1);
            } else {
              reactionsList.push({ emoji, userName, userId });
            }
            current[messageId] = reactionsList;
          }
          localStorage.setItem(`reactions_${conversationId}`, JSON.stringify(current));
          return current;
        });
      }
    };
    window.addEventListener('message-reaction', handleReactionEvent);
    return () => window.removeEventListener('message-reaction', handleReactionEvent);
  }, [activeConversationId]);

  useEffect(() => {
    if (activeConversationId) {
      const savedPins = localStorage.getItem(`pinned_msgs_${activeConversationId}`);
      setPinnedMsgIds(savedPins ? JSON.parse(savedPins) : []);
      const savedReactions = localStorage.getItem(`reactions_${activeConversationId}`);
      setMsgReactions(savedReactions ? JSON.parse(savedReactions) : {});
      const savedDeletes = localStorage.getItem(`deleted_${activeConversationId}`);
      setDeletedMsgIds(savedDeletes ? JSON.parse(savedDeletes) : {});
      const savedEdits = localStorage.getItem(`edits_${activeConversationId}`);
      setEditedContents(savedEdits ? JSON.parse(savedEdits) : {});
      setReplyingTo(null);
      setEditingMessageId(null);
      setEditText("");
      setSearchQuery("");
      setShowSearch(false);
      setIsRecording(false);
      setRecordDuration(0);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  }, [activeConversationId]);
  useEffect(() => {
    if (socket && activeConversationId) {
      socket.emit("room:join", { conversationId: activeConversationId });
      return () => {
        socket.emit("room:leave", { conversationId: activeConversationId });
      };
    }
  }, [socket, activeConversationId]);
  useEffect(() => {
    if (activeConversationId) {
      emitMarkAsRead(activeConversationId);
    }
  }, [activeConversationId, messages.length]);
  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  const handleInputChange = (e) => {
    setInputText(e.target.value);
    if (!activeConversationId) return;
    emitTypingStart(activeConversationId);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitTypingStop(activeConversationId);
    }, 2e3);
  };
  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && attachments.length === 0 || !activeConversationId) return;
    const tempId = `temp-${Date.now()}`;
    let finalPayloadText = inputText;
    if (replyingTo) {
      const replySender = activeConversation?.participants.find((p) => p.id === replyingTo.senderId);
      const senderName = replySender ? replySender.name : "Teammate";
      let quoteText = replyingTo.content;
      if (replyingTo.content?.startsWith('{"replyTo":')) {
        try {
          quoteText = JSON.parse(replyingTo.content).text;
        } catch {
        }
      }
      finalPayloadText = JSON.stringify({
        replyTo: {
          id: replyingTo.id,
          senderName,
          content: quoteText,
          attachments: replyingTo.attachments
        },
        text: inputText
      });
    }
    const sendUnlockAt = unlockTime ? new Date(unlockTime).toISOString() : null;
    emitSendMessage(activeConversationId, finalPayloadText, attachments, tempId, sendUnlockAt);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      emitTypingStop(activeConversationId);
    }
    setInputText("");
    setAttachments([]);
    setReplyingTo(null);
    setUnlockTime("");
    setShowLockPicker(false);
    setShowEmojiPicker(false);
    scrollToBottom();
  };
  const startVoiceRecording = () => {
    setIsRecording(true);
    setRecordDuration(0);
    recordingTimerRef.current = setInterval(() => {
      setRecordDuration((prev) => prev + 1);
    }, 1e3);
  };
  const stopAndSendVoiceNote = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    setIsRecording(false);
    const voiceNoteUrl = "#";
    const newAttachment = {
      name: `Voice Note (${recordDuration}s).mp3`,
      url: voiceNoteUrl,
      type: "voice"
    };
    const tempId = `temp-${Date.now()}`;
    emitSendMessage(activeConversationId, `\u{1F3A4} Voice message - ${recordDuration}s`, [newAttachment], tempId);
    setRecordDuration(0);
    scrollToBottom();
  };
  const cancelVoiceRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    setIsRecording(false);
    setRecordDuration(0);
  };
  const toggleVoicePlayback = (mId, durationStr) => {
    if (playingVoiceId === mId) {
      setPlayingVoiceId(null);
      if (playbackTimerRef.current) clearInterval(playbackTimerRef.current);
    } else {
      setPlayingVoiceId(mId);
      const totalSec = parseInt(durationStr) || 10;
      setVoicePlaybackProgress((prev) => ({ ...prev, [mId]: prev[mId] || 0 }));
      playbackTimerRef.current = setInterval(() => {
        setVoicePlaybackProgress((prev) => {
          const current = prev[mId] || 0;
          if (current >= 100) {
            setPlayingVoiceId(null);
            clearInterval(playbackTimerRef.current);
            return { ...prev, [mId]: 0 };
          }
          return { ...prev, [mId]: current + 100 / totalSec };
        });
      }, 1e3);
    }
  };
  const togglePinMessage = (mId) => {
    if (!activeConversationId) return;
    let updated = [...pinnedMsgIds];
    if (updated.includes(mId)) {
      updated = updated.filter((id) => id !== mId);
    } else {
      updated.push(mId);
    }
    setPinnedMsgIds(updated);
    localStorage.setItem(`pinned_msgs_${activeConversationId}`, JSON.stringify(updated));
  };
  const jumpToMessage = (mId) => {
    const el = document.getElementById(`msg-bubble-${mId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-4", "ring-indigo-500/50", "transition-all");
      setTimeout(() => {
        el.classList.remove("ring-4", "ring-indigo-500/50");
      }, 2e3);
    }
  };
  const addMsgReaction = (mId, emoji) => {
    if (!activeConversationId || !user) return;
    const msg = messages.find((m) => m.id === mId);
    const existingReactions = (msg?.reactions && msg.reactions.length > 0) ? msg.reactions : (msgReactions[mId] || []);
    const reactionsList = [...existingReactions];
    const existingIdx = reactionsList.findIndex((r) => r.userId === user.id && r.emoji === emoji);
    if (existingIdx > -1) {
      reactionsList.splice(existingIdx, 1);
    } else {
      reactionsList.push({
        emoji,
        userName: user.name,
        userId: user.id
      });
    }
    const current = { ...msgReactions, [mId]: reactionsList };
    setMsgReactions(current);
    localStorage.setItem(`reactions_${activeConversationId}`, JSON.stringify(current));
    useChatStore.getState().updateMessageReactions(mId, reactionsList);
    setActiveReactionPickerId(null);

    // Emit live reaction event over WebSocket
    try {
      if (socket && isConnected) {
        socket.emit("message:reaction", {
          conversationId: activeConversationId,
          messageId: mId,
          emoji,
          userId: user.id,
          userName: user.name
        });
      }
    } catch (err) {
      console.error("Failed to emit message reaction:", err);
    }
  };
  const deleteMessage = (mId, mode) => {
    if (!activeConversationId) return;
    const current = { ...deletedMsgIds, [mId]: mode };
    setDeletedMsgIds(current);
    localStorage.setItem(`deleted_${activeConversationId}`, JSON.stringify(current));
  };
  const startEditMessage = (mId, currentText) => {
    setEditingMessageId(mId);
    setEditText(currentText);
  };
  const saveEditMessage = (mId) => {
    if (!activeConversationId || !editText.trim()) return;
    const current = { ...editedContents, [mId]: editText.trim() };
    setEditedContents(current);
    localStorage.setItem(`edits_${activeConversationId}`, JSON.stringify(current));
    setEditingMessageId(null);
    setEditText("");
  };
  const handleFileChange = async (e) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const file = files[0];
      const formData = new FormData();
      formData.append("file", file);

      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { ...headers },
        body: formData
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAttachments([
          ...attachments,
          { name: data.name, url: data.url, type: data.fileType }
        ]);
      }
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setIsUploading(false);
    }
  };
  const handleRemoveAttachment = (idx) => {
    setAttachments(attachments.filter((_, i) => i !== idx));
  };
  const handleLoadMore = () => {
    if (messages.length > 0) {
      const earliestMessage = messages[0];
      fetchMessages(earliestMessage.createdAt);
    }
  };
  const openGroupSettings = async () => {
    setIsSettingsOpen(!isSettingsOpen);
    if (!activeConversation) return;
    setEditGroupName(activeConversation.groupName || "");
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch("/api/users", { headers });
      const data = await res.json();
      if (res.ok && data.success) {
        const participantIds = activeConversation.participants.map((p) => p.id);
        const filtered = data.users.filter((u) => !participantIds.includes(u.id));
        setNonParticipants(filtered);
      }
    } catch (err) {
      console.error("Error loading members:", err);
    }
  };
  const handleAddParticipant = async () => {
    if (!newParticipantId || !activeConversation) return;
    const currentList = activeConversation.participants.map((p) => p.id);
    const updated = [...currentList, newParticipantId];
    await updateGroupParticipants(activeConversation.id, updated);
    setNewParticipantId("");
    openGroupSettings();
  };
  const handleRemoveParticipant = async (pId) => {
    if (!activeConversation) return;
    const currentList = activeConversation.participants.map((p) => p.id);
    const updated = currentList.filter((id) => id !== pId);
    await updateGroupParticipants(activeConversation.id, updated);
    openGroupSettings();
  };
  const handleLeaveGroup = async () => {
    if (!activeConversation || !user) return;
    const currentList = activeConversation.participants.map((p) => p.id);
    const updated = currentList.filter((id) => id !== user.id);
    await updateGroupParticipants(activeConversation.id, updated);
    useChatStore.getState().selectConversation(null);
  };
  const handleRenameGroup = async () => {
    if (!editGroupName.trim() || !activeConversation) return;
    await renameGroup(activeConversation.id, editGroupName);
    setIsSettingsOpen(false);
  };
  const otherParticipant = activeConversation?.type === "direct" ? activeConversation.participants.find((p) => p.id !== user?.id) : null;
  let chatTitle = activeConversation?.groupName || "Chat Window";
  let chatAvatar = "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&h=150";
  let isOtherOnline = false;
  let statusCaption = "";
  if (activeConversation) {
    if (activeConversation.type === "direct") {
      const other = activeConversation.participants.find((p) => p.id !== user?.id);
      if (other) {
        chatTitle = other.name;
        chatAvatar = other.avatar || chatAvatar;
        isOtherOnline = onlineUsers.includes(other.id);
        statusCaption = isOtherOnline ? "Online" : "Offline";
      }
    } else {
      chatAvatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(activeConversation.groupName || "")}`;
      statusCaption = `${activeConversation.participants.length} members`;
    }
  }
  const activeTypingIds = activeConversationId ? typingUsers[activeConversationId] || [] : [];
  const otherTypists = activeTypingIds.filter((tid) => tid !== user?.id);
  if (!activeConversationId) {
    return <div className="flex-1 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-8 select-none transition-colors duration-150">
        <div className="h-16 w-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-4 animate-pulse">
          <Send className="h-7 w-7 text-indigo-500" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Chat Selected</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs text-center">
          Pick an existing conversation from the sidebar or search a teammate to launch a new connection.
        </p>
      </div>;
  }
  const highlightQuery = (text, search) => {
    if (!search.trim()) return text;
    const regex = new RegExp(`(${search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return <>
        {parts.map(
      (part, i) => part.toLowerCase() === search.toLowerCase() ? <mark key={i} className="bg-amber-300 text-slate-950 font-bold px-0.5 rounded">
              {part}
            </mark> : part
    )}
      </>;
  };
  return <div className="flex-1 bg-slate-50 dark:bg-slate-950 flex flex-col h-full min-w-0 relative transition-colors duration-150">
      {
    /* Top Conversation Header */
  }
      <div className="h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-4 md:px-6 flex items-center justify-between shrink-0 z-10 shadow-sm transition-colors duration-150">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <button
            onClick={() => selectConversation(null)}
            className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 transition-colors cursor-pointer shrink-0"
            title="Back to Chats"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative shrink-0">
            <img
    src={chatAvatar}
    alt={chatTitle}
    className="h-10 w-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
    referrerPolicy="no-referrer"
  />
            {activeConversation?.type === "direct" && isOtherOnline && <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{chatTitle}</h3>
            <p className={`text-[10px] uppercase tracking-wider font-semibold ${isOtherOnline ? "text-emerald-500" : "text-slate-400 dark:text-slate-500"}`}>
              {statusCaption}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {otherParticipant && activeConversation?.status === "accepted" && (
            <button
              onClick={() => initiateCall(activeConversationId, "voice", otherParticipant)}
              className="text-slate-400 dark:text-slate-500 hover:text-emerald-500 dark:hover:text-emerald-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              title="Start Voice Call"
            >
              <Phone className="h-5 w-5" />
            </button>
          )}

          {otherParticipant && activeConversation?.status === "accepted" && (
            <button
              onClick={() => initiateCall(activeConversationId, "video", otherParticipant)}
              className="text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              title="Start Video Call"
            >
              <Video className="h-5 w-5" />
            </button>
          )}

          {
    /* Search Message toggle */
  }
          <button
    onClick={() => setShowSearch(!showSearch)}
    className={`p-2 rounded-lg transition cursor-pointer ${showSearch ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400" : "text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}
    title="Search Messages"
  >
            <Search className="h-5 w-5" />
          </button>

          {activeConversation?.type === "group" && <button
    onClick={openGroupSettings}
    className="text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
    title="Group Information"
  >
              <Settings className="h-5 w-5" />
            </button>}
        </div>
      </div>

      {
    /* Expanded search header */
  }
      {showSearch && <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800/80 px-6 py-2.5 flex items-center gap-2.5 z-10 shrink-0 animate-fade-in">
          <Search className="h-4 w-4 text-slate-400" />
          <input
    type="text"
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    placeholder="Search keywords in this thread..."
    className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 outline-none placeholder-slate-400 dark:placeholder-slate-500"
  />
          {searchQuery && <button
    onClick={() => setSearchQuery("")}
    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
  >
              <X className="h-4 w-4" />
            </button>}
        </div>}

      {
    /* Group Settings Panel */
  }
      {isSettingsOpen && activeConversation?.type === "group" && <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800/80 p-6 space-y-4 shrink-0 z-10 animate-fade-in relative shadow-md transition-colors duration-150">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Group Administration</h4>
            <button
    onClick={() => setIsSettingsOpen(false)}
    className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
  >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rename Group</label>
              <div className="flex gap-2">
                <input
    type="text"
    value={editGroupName}
    onChange={(e) => setEditGroupName(e.target.value)}
    placeholder="New group name"
    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs text-slate-850 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10"
  />
                <button
    onClick={handleRenameGroup}
    className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
  >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Add Member</label>
              <div className="flex gap-2">
                <select
    value={newParticipantId}
    onChange={(e) => setNewParticipantId(e.target.value)}
    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 px-3 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500"
  >
                  <option value="">Select a user...</option>
                  {nonParticipants.map((np) => <option key={np.id} value={np.id}>
                      {np.name} ({np.email})
                    </option>)}
                </select>
                <button
    onClick={handleAddParticipant}
    disabled={!newParticipantId}
    className="px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 disabled:opacity-40 cursor-pointer"
  >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Members Directory</label>
            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
              {activeConversation.participants.map((p) => <div
    key={p.id}
    className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl py-1 px-2.5 flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200"
  >
                  <img
    src={p.avatar || "https://api.dicebear.com/7.x/adventurer/svg?seed=fallback"}
    alt={p.name}
    className="h-5 w-5 rounded-full object-cover"
    referrerPolicy="no-referrer"
  />
                  <span className="font-semibold truncate max-w-[120px]">{p.name}</span>
                  {activeConversation.groupAdmin === user?.id && p.id !== user?.id && <button
    onClick={() => handleRemoveParticipant(p.id)}
    className="text-slate-400 hover:text-rose-500 p-0.5 rounded transition cursor-pointer"
    title="Remove Member"
  >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>}
                  {p.id === activeConversation.groupAdmin && <span className="text-[9px] font-bold text-amber-700 bg-amber-50 border border-amber-200/50 px-1 rounded uppercase">Admin</span>}
                </div>)}
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
    onClick={handleLeaveGroup}
    className="py-1.5 px-4 bg-rose-50 border border-rose-200/60 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-xl transition cursor-pointer"
  >
              Leave Group Chat
            </button>
          </div>
        </div>}

      {
    /* Pinned Messages Banner */
  }
      {pinnedMsgIds.length > 0 && <div className="bg-indigo-50/50 dark:bg-indigo-950/20 border-b border-indigo-100/50 dark:border-indigo-900/20 px-6 py-2 flex items-center justify-between z-10 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Pin className="h-3.5 w-3.5 text-indigo-600 rotate-45 shrink-0 fill-indigo-600/30" />
            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 tracking-wider uppercase shrink-0">
              Pinned Message ({pinnedMsgIds.length}):
            </span>
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none min-w-0">
              {pinnedMsgIds.map((pid, idx) => {
    const pinMsg = messages.find((m) => m.id === pid);
    let textSnippet = "View pinned thread...";
    if (pinMsg) {
      let raw = pinMsg.content || "Attachment";
      if (raw.startsWith('{"replyTo":')) {
        try {
          raw = JSON.parse(raw).text;
        } catch {
        }
      }
      textSnippet = raw.length > 25 ? raw.slice(0, 25) + "..." : raw;
    }
    return <button
      key={pid}
      onClick={() => jumpToMessage(pid)}
      className="py-0.5 px-2 bg-white dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 rounded border border-indigo-100 dark:border-slate-700 hover:border-indigo-500 transition truncate max-w-[150px] shrink-0"
    >
                    #{idx + 1}: {textSnippet}
                  </button>;
  })}
            </div>
          </div>
        </div>}

      {
    /* Messages Viewer Area */
  }
      <div
    ref={messageContainerRef}
    className="flex-1 overflow-y-auto p-6 space-y-4 min-h-0 select-text bg-slate-50 dark:bg-slate-950 transition-colors duration-150"
  >
        {hasMoreMessages && <div className="flex justify-center pb-2">
            <button
    onClick={handleLoadMore}
    disabled={isMessagesLoading}
    className="py-1.5 px-3.5 bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-full text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider shadow-sm transition cursor-pointer flex items-center gap-1.5"
  >
              {isMessagesLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" /> : "Load Earlier Messages"}
            </button>
          </div>}

        {messages.length === 0 && !isMessagesLoading && <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 dark:text-slate-500">
            <p className="text-xs font-medium">This is the start of your encrypted conversation room.</p>
            <p className="text-[10px] mt-1">Send a greeting or attach a document to initiate the connection.</p>
          </div>}

        {
    /* Messages Stream */
  }
        {messages.map((m, idx) => {
    const isSelf = m.senderId === user?.id;
    const deleteMode = deletedMsgIds[m.id];
    if (deleteMode === "me") return null;
    const isEveryoneDeleted = deleteMode === "everyone";
    const editedContent = editedContents[m.id];
    const hasEdited = !!editedContent;
    const senderInfo = activeConversation?.participants.find((p) => p.id === m.senderId);
    const senderName = senderInfo ? senderInfo.name : "Unknown";
    const senderAvatar = senderInfo ? senderInfo.avatar : "https://api.dicebear.com/7.x/adventurer/svg?seed=fallback";
    const isRead = m.readBy && m.readBy.length > 1;
    const isOptimistic = m.id.startsWith("temp-");
    let replyToData = null;
    let bodyText = editedContent || m.content || "";
    if (!isEveryoneDeleted && m.content && m.content.startsWith('{"replyTo":')) {
      try {
        const parsed = JSON.parse(m.content);
        replyToData = parsed.replyTo;
        bodyText = editedContent || parsed.text;
      } catch {
      }
    }
    const isPinned = pinnedMsgIds.includes(m.id);
    const reactions = (msgReactions[m.id] !== undefined ? msgReactions[m.id] : m.reactions) || [];
    const isCallLog = typeof bodyText === "string" && bodyText.startsWith("📞");
    let callLogDetails = null;
    if (isCallLog) {
      const isMissed = bodyText.includes("Missed");
      const isVideo = bodyText.includes("Video");
      const durationMatch = bodyText.match(/\((.*?)\)/);
      const duration = durationMatch ? durationMatch[1] : null;
      callLogDetails = {
        isMissed,
        isVideo,
        label: isVideo ? "Video Call" : "Voice Call",
        duration: duration,
        statusText: isMissed ? "Missed Call" : (duration ? `Duration: ${duration}` : "Call Ended")
      };
    }
    return <div
      key={m.id}
      id={`msg-bubble-${m.id}`}
      onClick={(e) => {
        if (e.target.closest("button") || e.target.closest(".reaction-picker-overlay")) return;
        setSelectedMessageActionsId(selectedMessageActionsId === m.id ? null : m.id);
      }}
      className={`flex items-end gap-3 group/msg ${isSelf ? "justify-end" : "justify-start"} cursor-pointer`}
    >
              {!isSelf && <img
      src={senderAvatar}
      alt={senderName}
      className="h-8 w-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-800 bg-slate-100"
      referrerPolicy="no-referrer"
    />}
              <div className="max-w-[70%] space-y-1 relative">
                {
      /* Sender Name in Group Chat */
    }
                {!isSelf && activeConversation?.type === "group" && <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold tracking-wide pl-1">{senderName}</p>}

                {
      /* Hover Message Action Controls Bar */
    }
                <div className={`absolute top-0 flex items-center gap-1 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-0.5 z-10 transition duration-150 ${isSelf ? "right-[100%] mr-2" : "left-[100%] ml-2"} ${selectedMessageActionsId === m.id ? "opacity-100 visible" : "opacity-0 invisible group-hover/msg:opacity-100 group-hover/msg:visible"}`}>
                  {
      /* Emoji Reaction */
    }
                  <button
      onClick={() => setActiveReactionPickerId(activeReactionPickerId === m.id ? null : m.id)}
      className="p-1 rounded text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-700"
      title="React with Emoji"
    >
                    <Smile className="h-3.5 w-3.5" />
                  </button>

                  {
      /* Quoted Reply */
    }
                  {!isEveryoneDeleted && <button
      onClick={() => setReplyingTo(m)}
      className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-700"
      title="Reply / Quote"
    >
                      <CornerUpLeft className="h-3.5 w-3.5" />
                    </button>}

                  {
      /* Pin Message */
    }
                  <button
      onClick={() => togglePinMessage(m.id)}
      className={`p-1 rounded ${isPinned ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-700"}`}
      title={isPinned ? "Unpin message" : "Pin message"}
    >
                    <Pin className={`h-3.5 w-3.5 ${isPinned ? "fill-indigo-600 dark:fill-indigo-400 rotate-45" : ""}`} />
                  </button>

                  {
      /* Edit / Delete (Self Messages only) */
    }
                  {isSelf && !isEveryoneDeleted && <>
                      <button
      onClick={() => startEditMessage(m.id, bodyText)}
      className="p-1 rounded text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-700"
      title="Edit Message"
    >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
      onClick={() => deleteMessage(m.id, "everyone")}
      className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700"
      title="Delete for Everyone"
    >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    </>}
                  {
      /* Local delete for self */
    }
                  <button
      onClick={() => deleteMessage(m.id, "me")}
      className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-700"
      title="Delete for Me"
    >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {
      /* Inline Pop-over emoji picker */
    }
                {activeReactionPickerId === m.id && <div className={`absolute bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full p-1 shadow-lg z-20 flex gap-1 -top-10 ${isSelf ? "right-0" : "left-0"}`}>
                    {["\u{1F44D}", "\u2764\uFE0F", "\u{1F602}", "\u{1F62E}", "\u{1F622}", "\u{1F64F}"].map((emoji) => <button
      key={emoji}
      onClick={() => addMsgReaction(m.id, emoji)}
      className="p-1 text-sm hover:scale-125 transition"
    >
                        {emoji}
                      </button>)}
                  </div>}

                {
      /* Bubble Container */
    }
                <div className={`rounded-2xl relative shadow-sm flex flex-col overflow-hidden border transition-all ${isSelf ? "bg-indigo-600 border-indigo-700 text-white rounded-br-none" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none"}`}>
                  {
      /* Quoted Message Block Inside Bubble */
    }
                  {replyToData && <div className={`m-2 p-2 rounded-lg text-left border-l-4 border-indigo-500 text-xs flex flex-col gap-0.5 ${isSelf ? "bg-indigo-700/50 text-indigo-100" : "bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400"}`}>
                      <span className="font-bold text-[10px] text-indigo-500 dark:text-indigo-400">
                        {replyToData.senderName}
                      </span>
                      <span className="line-clamp-2 italic">
                        {replyToData.content}
                      </span>
                    </div>}

                  {
      /* Message Body Block */
    }
                  <div className="p-3 pb-1.5">
                    {isEveryoneDeleted ? (
                      <p className="text-xs italic text-slate-400 dark:text-slate-500 flex items-center gap-1 pl-1">
                        <Trash className="h-3 w-3 shrink-0" />
                        This message was deleted
                      </p>
                    ) : m.isLocked && !isSelf ? (
                      <div className="py-2.5 px-1.5 flex flex-col items-center justify-center text-center gap-3 w-56 md:w-64 select-none">
                        <div className="h-10 w-10 rounded-full bg-slate-50 dark:bg-slate-800/60 flex items-center justify-center text-indigo-500 shadow-sm border border-slate-100 dark:border-slate-700">
                          <Lock className="h-4.5 w-4.5 animate-pulse" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Locked Message</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">Content unlocks in:</p>
                        </div>
                        <MessageCountdown unlockAt={m.unlockAt} />
                        <p className="text-[9px] text-slate-400 dark:text-slate-500 leading-normal">
                          Unlocks {new Date(m.unlockAt).toLocaleDateString()} at {new Date(m.unlockAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    ) : (
                      <>
                        {editingMessageId === m.id ? (
                          <div className="space-y-1.5 p-1">
                            <input
                              type="text"
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              className="w-full bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs rounded p-1 outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                            <div className="flex justify-end gap-1">
                              <button
                                onClick={() => setEditingMessageId(null)}
                                className="px-2 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-[9px] font-bold rounded"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => saveEditMessage(m.id)}
                                className="px-2 py-0.5 bg-indigo-500 hover:bg-indigo-600 text-white text-[9px] font-bold rounded"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : callLogDetails ? (
                          <div className={`flex items-center gap-3 p-2.5 rounded-xl border select-none ${
                            callLogDetails.isMissed 
                              ? isSelf
                                ? "bg-rose-950/40 border-rose-500/40 text-rose-100"
                                : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300"
                              : isSelf 
                                ? "bg-indigo-700/50 border-indigo-400/40 text-white" 
                                : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                          }`}>
                            <div className={`p-2 rounded-full shrink-0 ${
                              callLogDetails.isMissed 
                                ? "bg-rose-500/20 text-rose-500" 
                                : "bg-emerald-500/20 text-emerald-400"
                            }`}>
                              {callLogDetails.isMissed ? (
                                <PhoneMissed className="h-4.5 w-4.5" />
                              ) : callLogDetails.isVideo ? (
                                <Video className="h-4.5 w-4.5" />
                              ) : (
                                <PhoneCall className="h-4.5 w-4.5" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold leading-tight">{callLogDetails.label}</span>
                                {callLogDetails.isMissed && (
                                  <span className="text-[9px] font-bold text-rose-500 uppercase tracking-wider px-1.5 py-0.2 rounded bg-rose-500/10 border border-rose-500/20">
                                    Missed
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] opacity-80 mt-0.5 font-medium">
                                {callLogDetails.statusText}
                              </p>
                            </div>
                            {otherParticipant && activeConversation?.status === "accepted" && (
                              <button
                                onClick={() => initiateCall(activeConversationId, callLogDetails.isVideo ? "video" : "voice", otherParticipant)}
                                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 transition cursor-pointer flex items-center gap-1 shrink-0"
                                title="Call back"
                              >
                                {callLogDetails.isVideo ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
                                <span>Call back</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">
                            {highlightQuery(bodyText, searchQuery)}
                          </p>
                        )}

                        {m.attachments && m.attachments.length > 0 && (
                          <div className="space-y-2 mt-2">
                            {m.attachments.map((att, attIdx) => {
                              if (att.type === "voice") {
                                const isPlaying = playingVoiceId === m.id;
                                const progress = voicePlaybackProgress[m.id] || 0;
                                const durationSeconds = att.name.match(/\((\d+)s\)/)?.[1] || "10";
                                return (
                                  <div
                                    key={attIdx}
                                    className={`rounded-xl p-3 border shadow-sm flex items-center gap-3 w-60 select-none ${isSelf ? "bg-indigo-700/40 border-indigo-500/30" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => toggleVoicePlayback(m.id, durationSeconds)}
                                      className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${isSelf ? "bg-white text-indigo-700" : "bg-indigo-600 text-white"}`}
                                    >
                                      {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                                    </button>
                                    <div className="flex-1 min-w-0 space-y-1">
                                      <div className="h-6 flex items-end gap-0.5 justify-between">
                                        {[20, 45, 60, 30, 80, 50, 95, 25, 40, 70, 35, 65, 45, 20].map((hVal, wIdx) => {
                                          const threshold = (wIdx / 14) * 100;
                                          const isPlayed = isPlaying && progress > threshold;
                                          return (
                                            <div
                                              key={wIdx}
                                              style={{ height: `${hVal}%` }}
                                              className={`w-1 rounded-full transition-colors ${isPlayed ? (isSelf ? "bg-white" : "bg-indigo-600") : isSelf ? "bg-indigo-400/40" : "bg-slate-300 dark:bg-slate-700"}`}
                                            />
                                          );
                                        })}
                                      </div>
                                      <div className="flex justify-between text-[8px] text-slate-400 dark:text-slate-500">
                                        <span>{isPlaying ? `${Math.floor((progress / 100) * parseInt(durationSeconds))}s` : "0:00"}</span>
                                        <span>{durationSeconds}s</span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                              return (
                                <div key={attIdx} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-w-sm shadow-sm bg-white dark:bg-slate-800">
                                  {att.type === "image" ? (
                                    <button
                                      onClick={() => setLightboxImage(att.url)}
                                      className="block relative group w-full text-left cursor-pointer"
                                    >
                                      <img src={att.url} alt={att.name} className="w-full h-auto max-h-60 object-cover" referrerPolicy="no-referrer" />
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                        <ExternalLink className="h-5 w-5 text-white" />
                                      </div>
                                    </button>
                                  ) : (
                                    <a
                                      href={att.url}
                                      download={att.name}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition text-slate-800 dark:text-slate-200"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <File className="h-4 w-4 text-indigo-500 shrink-0" />
                                        <span className="font-semibold truncate">{att.name}</span>
                                      </div>
                                      <CheckCheck className="h-4 w-4 text-slate-400 shrink-0" />
                                    </a>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {m.isLocked && isSelf && (
                          <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-indigo-100 dark:text-indigo-400 bg-indigo-700/50 dark:bg-slate-800/60 p-2 rounded-xl border border-indigo-500/30 dark:border-slate-700/40">
                            <Lock className="h-3.5 w-3.5 text-indigo-200 dark:text-indigo-400 animate-pulse shrink-0" />
                            <span>Locked for recipient until {new Date(m.unlockAt).toLocaleString()}</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {
      /* Bubble Footer */
    }
                  <div className={`px-3 pb-1.5 flex items-center justify-end gap-1.5 text-[9px] ${isSelf ? "text-indigo-200/90" : "text-slate-400 dark:text-slate-500"}`}>
                    {hasEdited && !isEveryoneDeleted && <span className="text-[8px] font-semibold italic uppercase">edited</span>}
                    <span>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    {isSelf && <span className="shrink-0">
                        {isOptimistic ? <div className="h-3 w-3 border border-white/30 border-t-white rounded-full animate-spin" /> : isRead ? <CheckCheck className="h-3.5 w-3.5 text-emerald-300 stroke-[2.5]" /> : <Check className="h-3.5 w-3.5 text-indigo-300 stroke-[2.5]" />}
                      </span>}
                  </div>
                </div>

                {
      /* Render reactions badge row beneath bubble */
    }
                {reactions.length > 0 && <div className={`flex flex-wrap gap-1 mt-1 ${isSelf ? "justify-end" : "justify-start"}`}>
                    {(() => {
      const groups = reactions.reduce((acc, r) => {
        acc[r.emoji] = (acc[r.emoji] || 0) + 1;
        return acc;
      }, {});
      return Object.entries(groups).map(([emoji, count]) => {
        const reactingUsers = reactions.filter((r) => r.emoji === emoji).map((r) => r.userName).join(", ");
        return <button
          key={emoji}
          onClick={() => addMsgReaction(m.id, emoji)}
          title={reactingUsers}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-[10px] py-0.5 px-1.5 rounded-full flex items-center gap-1 hover:border-indigo-400 transition"
        >
                            <span>{emoji}</span>
                            <span className="text-slate-500 dark:text-slate-400 font-bold">{count}</span>
                          </button>;
      });
    })()}
                  </div>}
              </div>
            </div>;
  })}

        {
    /* Live Typists indicators */
  }
        {otherTypists.length > 0 && <div className="flex items-center gap-2 pl-12 text-xs text-indigo-600 dark:text-indigo-400 font-semibold animate-pulse">
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:0.2s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:0.4s]" />
            </div>
            <span>typing...</span>
          </div>}

        <div ref={messagesEndRef} />
      </div>

      {
    /* Upload files previews indicator tray */
  }
      {attachments.length > 0 && <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 shrink-0 animate-fade-in">
          {attachments.map((att, idx) => <div
    key={idx}
    className="bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl p-2 pr-1 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 max-w-xs shadow-sm"
  >
              {att.type === "image" ? <ImageIcon className="h-4 w-4 text-indigo-500 shrink-0" /> : <File className="h-4 w-4 text-emerald-500 shrink-0" />}
              <span className="truncate font-medium flex-1">{att.name}</span>
              <button
    onClick={() => handleRemoveAttachment(idx)}
    className="text-slate-400 hover:text-slate-650 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
  >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>)}
        </div>}

      {
    /* Reply-to Preview Banner above Input Bar */
  }
      {replyingTo && <div className="px-6 py-3 bg-indigo-50/70 dark:bg-indigo-950/30 border-t border-indigo-100 dark:border-indigo-900 flex items-center justify-between shrink-0 animate-fade-in gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <CornerUpLeft className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <div className="min-w-0 text-xs">
              <p className="font-bold text-indigo-950 dark:text-indigo-300">
                Replying to {activeConversation?.participants.find((p) => p.id === replyingTo.senderId)?.name || "Teammate"}
              </p>
              <p className="text-slate-500 dark:text-slate-400 truncate italic mt-0.5">
                {replyingTo.content?.startsWith('{"replyTo":') ? JSON.parse(replyingTo.content).text : replyingTo.content}
              </p>
            </div>
          </div>
          <button
    onClick={() => setReplyingTo(null)}
    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-full hover:bg-white dark:hover:bg-slate-850 shadow-sm"
  >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>}

      {
    /* Voice Recording Activity Banner */
  }
      {isRecording && <div className="px-6 py-3 bg-rose-50/70 dark:bg-rose-950/20 border-t border-rose-100 dark:border-rose-900 flex items-center justify-between shrink-0 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 tracking-wider uppercase">
              Voice Note Recording... ({recordDuration}s)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
    onClick={cancelVoiceRecording}
    className="py-1 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition"
  >
              Cancel
            </button>
            <button
    onClick={stopAndSendVoiceNote}
    className="py-1 px-3 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg transition"
  >
              Stop & Send
            </button>
          </div>
        </div>}

      {
    /* Bottom Action Footer Input Bar */
  }
      <div className="p-3 md:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800/80 shrink-0 shadow-sm transition-colors duration-150">
        {activeConversation?.type === "direct" && activeConversation?.status === "pending" ? activeConversation.requestSenderId === user?.id ? <div className="flex flex-col items-center justify-center py-4 px-6 text-center bg-slate-50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl animate-fade-in space-y-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-full">
                <Send className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Chat Request Sent</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                  Waiting for the recipient to accept your chat request. You can send messages as soon as they accept!
                </p>
              </div>
            </div> : <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-6 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl animate-fade-in">
              <div className="flex items-center gap-3.5 text-left">
                <div className="p-2.5 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 rounded-full shrink-0">
                  <CheckSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Incoming Chat Request</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Would you like to accept this chat request and start chatting?
                  </p>
                </div>
              </div>
              <button
    onClick={() => acceptConversationRequest(activeConversation.id)}
    className="w-full sm:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-indigo-500/10 shrink-0"
  >
                <Check className="h-4 w-4" />
                <span>Accept Request</span>
              </button>
            </div> : <>
            {unlockTime && (
              <div className="mb-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-center justify-between gap-2 animate-fade-in select-none">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4 animate-pulse text-amber-500 shrink-0" />
                  <span>Message will remain locked until <strong>{new Date(unlockTime).toLocaleString()}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={() => setUnlockTime("")}
                  className="p-1 hover:bg-amber-500/20 rounded-full transition"
                  title="Remove Lock Delay"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex items-center gap-1 md:gap-2.5">
              {
                /* File Upload click trigger */
              }
              <label className="text-slate-400 hover:text-indigo-600 p-1.5 md:p-2.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer shrink-0">
                <Paperclip className="h-5 w-5" />
                <input
                  type="file"
                  onChange={handleFileChange}
                  disabled={isUploading || isRecording}
                  className="hidden"
                />
              </label>

              {
                /* Voice Record trigger */
              }
              <button
                type="button"
                disabled={isUploading || isRecording}
                onClick={startVoiceRecording}
                className="text-slate-400 hover:text-rose-500 p-1.5 md:p-2.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer shrink-0 disabled:opacity-30"
                title="Record Voice Note"
              >
                <Mic className="h-5 w-5" />
              </button>

              {
                /* Main composition line */
              }
              <input
                type="text"
                value={inputText}
                onChange={handleInputChange}
                placeholder={isUploading ? "Uploading file..." : isRecording ? "Recording..." : "Type an encrypted message..."}
                disabled={isUploading || isRecording}
                className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-xl py-2 px-2.5 md:py-2.5 md:px-4 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition disabled:opacity-50"
              />

              {/* Emoji Picker Button */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={`p-1.5 md:p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-center ${
                    showEmojiPicker
                      ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/25"
                      : "text-slate-400 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800/60 border-transparent"
                  }`}
                  title="Insert Emoji"
                >
                  <Smile className="h-5 w-5" />
                </button>

                {showEmojiPicker && (
                  <div className="absolute bottom-full right-0 mb-3 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-30 w-64 animate-fade-in animate-scale-up">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                      <span>Insert Emoji</span>
                      <button
                        type="button"
                        onClick={() => setShowEmojiPicker(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-8 gap-1 max-h-40 overflow-y-auto p-1 custom-scrollbar">
                      {[
                        "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣",
                        "😊", "😇", "🙂", "🙃", "😉", "😌", "😍", "🥰",
                        "😘", "😗", "😙", "😚", "😋", "😛", "😝", "😜",
                        "🤪", "🤨", "🧐", "🤓", "😎", "🤩", "🥳", "😏",
                        "😒", "😞", "😔", "😟", "😕", "🙁", "☹️", "😣",
                        "😖", "😫", "😩", "🥺", "😢", "😭", "😤", "😠",
                        "😡", "🤬", "🤯", "😳", "🥵", "🥶", "😱", "😨",
                        "😰", "😥", "😓", "🤗", "🤔", "🤭", "🤫", "🤥",
                        "😶", "😐", "😑", "😬", "🙄", "😯", "😦", "😧",
                        "😮", "😲", "🥱", "😴", "🤤", "😪", "😵", "🤐",
                        "🥴", "🤢", "🤮", "🤧", "😷", "🤒", "🤕", "🤑",
                        "🤠", "😈", "👿", "👹", "👺", "🤡", "💩", "👻",
                        "💀", "☠️", "👽", "👾", "🤖", "🎃", "😺", "😸",
                        "👋", "🤚", "🖐️", "✋", "🖖", "👌", "🤏", "✌️",
                        "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕",
                        "👇", "☝️", "👍", "👎", "✊", "👊", "🤛", "🤜",
                        "👏", "🙌", "👐", "🤲", "🤝", "🙏", "✍️", "💅",
                        "🤳", "💪", "🦾", "🦿", "🦵", "🦶", "👂", "🦻",
                        "👃", "🧠", "🦷", "🦴", "👀", "👁️", "👅", "👄",
                        "💋", "🩸", "❤️", "🧡", "💛", "💚", "💙", "💜",
                        "🖤", "🤍", "🤎", "💔", "❤️‍🔥", "❤️‍🩹", "❣️", "💕",
                        "💞", "💓", "💗", "💖", "💘", "💝", "💟", "🕉️",
                        "🌟", "⭐", "✨", "⚡", "💥", "🔥", "🌈", "☀️"
                      ].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setInputText((prev) => prev + emoji);
                          }}
                          className="p-1 text-lg hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition hover:scale-125 duration-100 flex items-center justify-center cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Schedule Lock Button */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowLockPicker(!showLockPicker)}
                  className={`p-1.5 md:p-2.5 rounded-xl border transition cursor-pointer flex items-center justify-center ${
                    unlockTime
                      ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25"
                      : "text-slate-400 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800/60 border-transparent"
                  }`}
                  title={unlockTime ? `Locked until ${new Date(unlockTime).toLocaleString()}` : "Schedule Locked Message"}
                >
                  <Lock className="h-5 w-5" />
                </button>

                {showLockPicker && (
                  <div className="absolute bottom-full right-0 mb-3 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-30 w-64 space-y-2.5 animate-fade-in animate-scale-up">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                      <span>Lock Message Until</span>
                      <button
                        type="button"
                        onClick={() => {
                          setUnlockTime("");
                          setShowLockPicker(false);
                        }}
                        className="text-rose-500 hover:text-rose-600 text-[10px] font-semibold"
                      >
                        Clear
                      </button>
                    </div>
                    <input
                      type="datetime-local"
                      value={unlockTime}
                      min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} // min 1 min in future
                      onChange={(e) => setUnlockTime(e.target.value)}
                      className="w-full text-xs p-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:border-indigo-500"
                    />
                    <div className="flex justify-end gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setShowLockPicker(false)}
                        className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-indigo-400 rounded-lg font-bold transition"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={!inputText.trim() && attachments.length === 0 || isUploading || isRecording}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 md:p-2.5 rounded-xl transition shrink-0 cursor-pointer disabled:opacity-40 disabled:hover:bg-indigo-600"
              >
                {isUploading ? <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </form>
          </>}
      </div>

      {
    /* Lightbox Fullscreen backdrop */
  }
      {lightboxImage && <div
    onClick={() => setLightboxImage(null)}
    className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in select-none cursor-zoom-out"
  >
          <div className="absolute top-4 right-4 text-white hover:text-slate-300 bg-black/40 p-2 rounded-full cursor-pointer transition">
            <X className="h-6 w-6" />
          </div>
          <img
    src={lightboxImage}
    alt="Expanded view"
    className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain animate-scale-up"
    referrerPolicy="no-referrer"
  />
        </div>}
    </div>;
}
