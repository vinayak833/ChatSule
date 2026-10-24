import React from "react";
import MessageCountdown from "./MessageCountdown.jsx";
import { getAnimalAvatar } from "../../utils/avatar.js";
import {
  Smile,
  CornerUpLeft,
  Pin,
  Edit3,
  Trash,
  X,
  Lock,
  Phone,
  Video,
  PhoneMissed,
  PhoneCall,
  Play,
  Pause,
  ExternalLink,
  File,
  Check,
  CheckCheck
} from "lucide-react";

export default function MessageItem({
  message: m,
  user,
  activeConversation,
  isPinned,
  deletedMode,
  editedContent,
  reactions,
  activeReactionPickerId,
  setActiveReactionPickerId,
  selectedMessageActionsId,
  setSelectedMessageActionsId,
  editingMessageId,
  editText,
  setEditText,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDeleteMessage,
  onTogglePin,
  onReply,
  onAddReaction,
  onLightboxImage,
  searchQuery,
  playingVoiceId,
  voicePlaybackProgress,
  onToggleVoicePlayback,
  onInitiateCall
}) {
  if (deletedMode === "me") return null;

  const isSelf = m.senderId === user?.id;
  const isEveryoneDeleted = deletedMode === "everyone";
  const hasEdited = !!editedContent;
  const senderInfo = activeConversation?.participants.find((p) => p.id === m.senderId);
  const senderName = senderInfo ? senderInfo.name : "Unknown";
  const senderAvatar = senderInfo?.avatar || getAnimalAvatar(senderName);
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
      // Keep bodyText as is
    }
  }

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
      duration,
      statusText: isMissed ? "Missed Call" : (duration ? `Duration: ${duration}` : "Call Ended")
    };
  }

  const highlightQuery = (text, search) => {
    if (!search || !search.trim()) return text;
    const regex = new RegExp(`(${search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === search.toLowerCase() ? (
            <mark key={i} className="bg-amber-300 text-slate-950 font-bold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const otherParticipant = activeConversation?.type === "direct"
    ? activeConversation.participants.find((p) => p.id !== user?.id)
    : null;

  return (
    <div
      id={`msg-bubble-${m.id}`}
      onClick={(e) => {
        if (e.target.closest("button") || e.target.closest(".reaction-picker-overlay")) return;
        setSelectedMessageActionsId(selectedMessageActionsId === m.id ? null : m.id);
      }}
      className={`flex items-end gap-3 group/msg ${isSelf ? "justify-end" : "justify-start"} cursor-pointer`}
    >
      {!isSelf && (
        <img
          src={senderAvatar}
          alt={senderName}
          className="h-8 w-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-800 bg-slate-100"
          referrerPolicy="no-referrer"
        />
      )}

      <div className="max-w-[70%] space-y-1 relative">
        {/* Sender Name in Group Chat */}
        {!isSelf && activeConversation?.type === "group" && (
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold tracking-wide pl-1">{senderName}</p>
        )}

        {/* Hover/Tap Message Action Controls Bar */}
        <div
          className={`absolute top-0 flex items-center gap-1 bg-white dark:bg-slate-800 rounded-lg shadow-md border border-slate-200 dark:border-slate-700 p-0.5 z-10 transition duration-150 ${
            isSelf ? "right-[100%] mr-2" : "left-[100%] ml-2"
          } ${selectedMessageActionsId === m.id ? "opacity-100 visible" : "opacity-0 invisible group-hover/msg:opacity-100 group-hover/msg:visible"}`}
        >
          {/* Emoji Reaction */}
          <button
            onClick={() => setActiveReactionPickerId(activeReactionPickerId === m.id ? null : m.id)}
            className="p-1 rounded text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-700"
            title="React with Emoji"
          >
            <Smile className="h-3.5 w-3.5" />
          </button>

          {/* Quoted Reply */}
          {!isEveryoneDeleted && (
            <button
              onClick={() => onReply(m)}
              className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-700"
              title="Reply / Quote"
            >
              <CornerUpLeft className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Pin Message */}
          <button
            onClick={() => onTogglePin(m.id)}
            className={`p-1 rounded ${isPinned ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-700"}`}
            title={isPinned ? "Unpin message" : "Pin message"}
          >
            <Pin className={`h-3.5 w-3.5 ${isPinned ? "fill-indigo-600 dark:fill-indigo-400 rotate-45" : ""}`} />
          </button>

          {/* Edit / Delete (Self Messages only) */}
          {isSelf && !isEveryoneDeleted && (
            <>
              <button
                onClick={() => onStartEdit(m.id, bodyText)}
                className="p-1 rounded text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Edit Message"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => onDeleteMessage(m.id, "everyone")}
                className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                title="Delete for Everyone"
              >
                <Trash className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {/* Local delete for self */}
          <button
            onClick={() => onDeleteMessage(m.id, "me")}
            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-700"
            title="Delete for Me"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Inline Pop-over emoji picker */}
        {activeReactionPickerId === m.id && (
          <div className={`absolute bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full p-1 shadow-lg z-20 flex gap-1 -top-10 ${isSelf ? "right-0" : "left-0"}`}>
            {["👍", "❤️", "😂", "😮", "😢", "🙏"].map((emoji) => (
              <button
                key={emoji}
                onClick={() => onAddReaction(m.id, emoji)}
                className="p-1 text-sm hover:scale-125 transition"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Bubble Container */}
        <div
          className={`rounded-2xl relative shadow-sm flex flex-col overflow-hidden border transition-all ${
            isSelf
              ? "bg-indigo-600 border-indigo-700 text-white rounded-br-none"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none"
          }`}
        >
          {/* Quoted Message Block Inside Bubble */}
          {replyToData && (
            <div
              className={`m-2 p-2 rounded-lg text-left border-l-4 border-indigo-500 text-xs flex flex-col gap-0.5 ${
                isSelf ? "bg-indigo-700/50 text-indigo-100" : "bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400"
              }`}
            >
              <span className="font-bold text-[10px] text-indigo-500 dark:text-indigo-400">
                {replyToData.senderName}
              </span>
              <span className="line-clamp-2 italic">
                {replyToData.content}
              </span>
            </div>
          )}

          {/* Message Body Block */}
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
                  Unlocks {new Date(m.unlockAt).toLocaleDateString()} at{" "}
                  {new Date(m.unlockAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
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
                        onClick={onCancelEdit}
                        className="px-2 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-[9px] font-bold rounded"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => onSaveEdit(m.id)}
                        className="px-2 py-0.5 bg-indigo-500 hover:bg-indigo-600 text-white text-[9px] font-bold rounded"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : callLogDetails ? (
                  <div
                    className={`flex items-center gap-3 p-2.5 rounded-xl border select-none ${
                      callLogDetails.isMissed
                        ? isSelf
                          ? "bg-rose-950/40 border-rose-500/40 text-rose-100"
                          : "bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300"
                        : isSelf
                        ? "bg-indigo-700/50 border-indigo-400/40 text-white"
                        : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                    }`}
                  >
                    <div
                      className={`p-2 rounded-full shrink-0 ${
                        callLogDetails.isMissed
                          ? "bg-rose-500/20 text-rose-500"
                          : "bg-emerald-500/20 text-emerald-400"
                      }`}
                    >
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
                        onClick={() =>
                          onInitiateCall(
                            activeConversation.id,
                            callLogDetails.isVideo ? "video" : "voice",
                            otherParticipant
                          )
                        }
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

                {/* Attachments Section */}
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
                            className={`rounded-xl p-3 border shadow-sm flex items-center gap-3 w-60 select-none ${
                              isSelf ? "bg-indigo-700/40 border-indigo-500/30" : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onToggleVoicePlayback(m.id, durationSeconds)}
                              className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                                isSelf ? "bg-white text-indigo-700" : "bg-indigo-600 text-white"
                              }`}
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
                                      className={`w-1 rounded-full transition-colors ${
                                        isPlayed ? (isSelf ? "bg-white" : "bg-indigo-600") : isSelf ? "bg-indigo-400/40" : "bg-slate-300 dark:bg-slate-700"
                                      }`}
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
                              onClick={() => onLightboxImage(att.url)}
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

                {/* Locked indicator for sender */}
                {m.isLocked && isSelf && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-indigo-100 dark:text-indigo-400 bg-indigo-700/50 dark:bg-slate-800/60 p-2 rounded-xl border border-indigo-500/30 dark:border-slate-700/40">
                    <Lock className="h-3.5 w-3.5 text-indigo-200 dark:text-indigo-400 animate-pulse shrink-0" />
                    <span>Locked for recipient until {new Date(m.unlockAt).toLocaleString()}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bubble Footer */}
          <div className={`px-3 pb-1.5 flex items-center justify-end gap-1.5 text-[9px] ${isSelf ? "text-indigo-200/90" : "text-slate-400 dark:text-slate-500"}`}>
            {hasEdited && !isEveryoneDeleted && <span className="text-[8px] font-semibold italic uppercase">edited</span>}
            <span>
              {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            {isSelf && (
              <span className="shrink-0">
                {isOptimistic ? (
                  <div className="h-3 w-3 border border-white/30 border-t-white rounded-full animate-spin" />
                ) : isRead ? (
                  <CheckCheck className="h-3.5 w-3.5 text-emerald-300 stroke-[2.5]" />
                ) : (
                  <Check className="h-3.5 w-3.5 text-indigo-300 stroke-[2.5]" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Reactions badge row beneath bubble */}
        {reactions.length > 0 && (
          <div className={`flex flex-wrap gap-1 mt-1 ${isSelf ? "justify-end" : "justify-start"}`}>
            {(() => {
              const groups = reactions.reduce((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {});
              return Object.entries(groups).map(([emoji, count]) => {
                const reactingUsers = reactions.filter((r) => r.emoji === emoji).map((r) => r.userName).join(", ");
                return (
                  <button
                    key={emoji}
                    onClick={() => onAddReaction(m.id, emoji)}
                    title={reactingUsers}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm text-[10px] py-0.5 px-1.5 rounded-full flex items-center gap-1 hover:border-indigo-400 transition"
                  >
                    <span>{emoji}</span>
                    <span className="text-slate-500 dark:text-slate-400 font-bold">{count}</span>
                  </button>
                );
              });
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
