import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useChatStore } from "../store/chatStore.js";
import { useSocketStore } from "../store/socketStore.js";
import { useCallStore } from "../store/callStore.js";
import { getAnimalAvatar } from "../utils/avatar.js";
import ChatHeader from "./chat/ChatHeader.jsx";
import GroupSettingsDrawer from "./chat/GroupSettingsDrawer.jsx";
import PinnedMessagesBanner from "./chat/PinnedMessagesBanner.jsx";
import MessageItem from "./chat/MessageItem.jsx";
import ChatInput from "./chat/ChatInput.jsx";
import LightboxModal from "./chat/LightboxModal.jsx";
import { Send, Loader2 } from "lucide-react";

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
    window.addEventListener("message-reaction", handleReactionEvent);
    return () => window.removeEventListener("message-reaction", handleReactionEvent);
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
    }, 2000);
  };

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && attachments.length === 0) || !activeConversationId) return;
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
          // Fallback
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
    }, 1000);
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
    emitSendMessage(activeConversationId, `🎤 Voice message - ${recordDuration}s`, [newAttachment], tempId);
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
      }, 1000);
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
      }, 2000);
    }
  };

  const addMsgReaction = (mId, emoji) => {
    if (!activeConversationId || !user) return;
    const msg = messages.find((m) => m.id === mId);
    const existingReactions = msg?.reactions && msg.reactions.length > 0 ? msg.reactions : msgReactions[mId] || [];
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

  const otherParticipant = activeConversation?.type === "direct"
    ? activeConversation.participants.find((p) => p.id !== user?.id)
    : null;

  let chatTitle = activeConversation?.groupName || "Chat Window";
  let chatAvatar = getAnimalAvatar("chat");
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
    return (
      <div className="flex-1 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-8 select-none transition-colors duration-150">
        <div className="h-16 w-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-600 mb-4 animate-pulse">
          <Send className="h-7 w-7 text-indigo-500" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Chat Selected</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs text-center">
          Pick an existing conversation from the sidebar or search a teammate to launch a new connection.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-slate-50 dark:bg-slate-950 flex flex-col h-full min-w-0 relative transition-colors duration-150">
      {/* Top Conversation Header */}
      <ChatHeader
        chatTitle={chatTitle}
        chatAvatar={chatAvatar}
        isOtherOnline={isOtherOnline}
        statusCaption={statusCaption}
        activeConversation={activeConversation}
        otherParticipant={otherParticipant}
        showSearch={showSearch}
        setShowSearch={setShowSearch}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onBack={() => selectConversation(null)}
        onVoiceCall={() => initiateCall(activeConversationId, "voice", otherParticipant)}
        onVideoCall={() => initiateCall(activeConversationId, "video", otherParticipant)}
        onOpenGroupSettings={openGroupSettings}
      />

      {/* Group Settings Panel */}
      <GroupSettingsDrawer
        isOpen={isSettingsOpen}
        activeConversation={activeConversation}
        user={user}
        editGroupName={editGroupName}
        setEditGroupName={setEditGroupName}
        onRenameGroup={handleRenameGroup}
        newParticipantId={newParticipantId}
        setNewParticipantId={setNewParticipantId}
        nonParticipants={nonParticipants}
        onAddParticipant={handleAddParticipant}
        onRemoveParticipant={handleRemoveParticipant}
        onLeaveGroup={handleLeaveGroup}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* Pinned Messages Banner */}
      <PinnedMessagesBanner
        pinnedMsgIds={pinnedMsgIds}
        messages={messages}
        onJumpToMessage={jumpToMessage}
      />

      {/* Messages Viewer Area */}
      <div
        ref={messageContainerRef}
        className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 space-y-3 sm:space-y-4 min-h-0 select-text bg-slate-50 dark:bg-slate-950 transition-colors duration-150"
      >
        {hasMoreMessages && (
          <div className="flex justify-center pb-2">
            <button
              onClick={handleLoadMore}
              disabled={isMessagesLoading}
              className="py-1.5 px-3.5 bg-white dark:bg-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-full text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider shadow-sm transition cursor-pointer flex items-center gap-1.5"
            >
              {isMessagesLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              ) : (
                "Load Earlier Messages"
              )}
            </button>
          </div>
        )}

        {messages.length === 0 && !isMessagesLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 dark:text-slate-500">
            <p className="text-xs font-medium">This is the start of your encrypted conversation room.</p>
            <p className="text-[10px] mt-1">Send a greeting or attach a document to initiate the connection.</p>
          </div>
        )}

        {/* Messages Stream */}
        {messages.map((m) => (
          <MessageItem
            key={m.id}
            message={m}
            user={user}
            activeConversation={activeConversation}
            isPinned={pinnedMsgIds.includes(m.id)}
            deletedMode={deletedMsgIds[m.id]}
            editedContent={editedContents[m.id]}
            reactions={(msgReactions[m.id] !== undefined ? msgReactions[m.id] : m.reactions) || []}
            activeReactionPickerId={activeReactionPickerId}
            setActiveReactionPickerId={setActiveReactionPickerId}
            selectedMessageActionsId={selectedMessageActionsId}
            setSelectedMessageActionsId={setSelectedMessageActionsId}
            editingMessageId={editingMessageId}
            editText={editText}
            setEditText={setEditText}
            onStartEdit={startEditMessage}
            onSaveEdit={saveEditMessage}
            onCancelEdit={() => setEditingMessageId(null)}
            onDeleteMessage={deleteMessage}
            onTogglePin={togglePinMessage}
            onReply={(msg) => setReplyingTo(msg)}
            onAddReaction={addMsgReaction}
            onLightboxImage={(url) => setLightboxImage(url)}
            searchQuery={searchQuery}
            playingVoiceId={playingVoiceId}
            voicePlaybackProgress={voicePlaybackProgress}
            onToggleVoicePlayback={toggleVoicePlayback}
            onInitiateCall={initiateCall}
          />
        ))}

        {/* Live Typists indicators */}
        {otherTypists.length > 0 && (
          <div className="flex items-center gap-2 pl-12 text-xs text-indigo-600 dark:text-indigo-400 font-semibold animate-pulse">
            <div className="flex gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:0.2s]" />
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400 animate-bounce [animation-delay:0.4s]" />
            </div>
            <span>typing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom Action Footer Input Bar & Attachments / Reply Banners */}
      <ChatInput
        activeConversation={activeConversation}
        user={user}
        inputText={inputText}
        setInputText={setInputText}
        onInputChange={handleInputChange}
        onSubmit={handleSendMessage}
        attachments={attachments}
        onRemoveAttachment={handleRemoveAttachment}
        onFileChange={handleFileChange}
        isUploading={isUploading}
        isRecording={isRecording}
        recordDuration={recordDuration}
        onStartRecording={startVoiceRecording}
        onCancelRecording={cancelVoiceRecording}
        onStopRecording={stopAndSendVoiceNote}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        unlockTime={unlockTime}
        setUnlockTime={setUnlockTime}
        showEmojiPicker={showEmojiPicker}
        setShowEmojiPicker={setShowEmojiPicker}
        showLockPicker={showLockPicker}
        setShowLockPicker={setShowLockPicker}
        onAcceptRequest={() => acceptConversationRequest(activeConversation.id)}
      />

      {/* Lightbox Fullscreen backdrop */}
      <LightboxModal
        src={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}
