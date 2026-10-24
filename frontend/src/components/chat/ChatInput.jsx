import React from "react";
import {
  Send,
  Paperclip,
  Mic,
  Smile,
  Lock,
  X,
  File,
  Image as ImageIcon,
  CornerUpLeft,
  Check,
  CheckSquare
} from "lucide-react";

export default function ChatInput({
  activeConversation,
  user,
  inputText,
  setInputText,
  onInputChange,
  onSubmit,
  attachments,
  onRemoveAttachment,
  onFileChange,
  isUploading,
  isRecording,
  recordDuration,
  onStartRecording,
  onCancelRecording,
  onStopRecording,
  replyingTo,
  onCancelReply,
  unlockTime,
  setUnlockTime,
  showEmojiPicker,
  setShowEmojiPicker,
  showLockPicker,
  setShowLockPicker,
  onAcceptRequest
}) {
  const isDirectPending =
    activeConversation?.type === "direct" && activeConversation?.status === "pending";
  const isRequestSender = activeConversation?.requestSenderId === user?.id;

  return (
    <>
      {/* Upload files previews indicator tray */}
      {attachments.length > 0 && (
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2 shrink-0 animate-fade-in">
          {attachments.map((att, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-700 rounded-xl p-2 pr-1 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 max-w-xs shadow-sm"
            >
              {att.type === "image" ? (
                <ImageIcon className="h-4 w-4 text-indigo-500 shrink-0" />
              ) : (
                <File className="h-4 w-4 text-emerald-500 shrink-0" />
              )}
              <span className="truncate font-medium flex-1">{att.name}</span>
              <button
                type="button"
                onClick={() => onRemoveAttachment(idx)}
                className="text-slate-400 hover:text-slate-650 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Reply-to Preview Banner above Input Bar */}
      {replyingTo && (
        <div className="px-6 py-3 bg-indigo-50/70 dark:bg-indigo-950/30 border-t border-indigo-100 dark:border-indigo-900 flex items-center justify-between shrink-0 animate-fade-in gap-3">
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
            type="button"
            onClick={onCancelReply}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-full hover:bg-white dark:hover:bg-slate-850 shadow-sm"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Voice Recording Activity Banner */}
      {isRecording && (
        <div className="px-6 py-3 bg-rose-50/70 dark:bg-rose-950/20 border-t border-rose-100 dark:border-rose-900 flex items-center justify-between shrink-0 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full bg-rose-600 animate-ping shrink-0" />
            <span className="text-xs font-bold text-rose-700 dark:text-rose-400 tracking-wider uppercase">
              Voice Note Recording... ({recordDuration}s)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancelRecording}
              className="py-1 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onStopRecording}
              className="py-1 px-3 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg transition"
            >
              Stop & Send
            </button>
          </div>
        </div>
      )}

      {/* Bottom Action Footer Input Bar */}
      <div className="p-3 md:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800/80 shrink-0 shadow-sm transition-colors duration-150">
        {isDirectPending ? (
          isRequestSender ? (
            <div className="flex flex-col items-center justify-center py-4 px-6 text-center bg-slate-50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl animate-fade-in space-y-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-full">
                <Send className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Chat Request Sent</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                  Waiting for the recipient to accept your chat request. You can send messages as soon as they accept!
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-6 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl animate-fade-in">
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
                type="button"
                onClick={onAcceptRequest}
                className="w-full sm:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-indigo-500/10 shrink-0"
              >
                <Check className="h-4 w-4" />
                <span>Accept Request</span>
              </button>
            </div>
          )
        ) : (
          <>
            {unlockTime && (
              <div className="mb-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-center justify-between gap-2 animate-fade-in select-none">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="h-4 w-4 animate-pulse text-amber-500 shrink-0" />
                  <span>
                    Message will remain locked until <strong>{new Date(unlockTime).toLocaleString()}</strong>
                  </span>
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

            <form onSubmit={onSubmit} className="flex items-center gap-1 md:gap-2.5">
              {/* File Upload click trigger */}
              <label className="text-slate-400 hover:text-indigo-600 p-1.5 md:p-2.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer shrink-0">
                <Paperclip className="h-5 w-5" />
                <input
                  type="file"
                  onChange={onFileChange}
                  disabled={isUploading || isRecording}
                  className="hidden"
                />
              </label>

              {/* Voice Record trigger */}
              <button
                type="button"
                disabled={isUploading || isRecording}
                onClick={onStartRecording}
                className="text-slate-400 hover:text-rose-500 p-1.5 md:p-2.5 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer shrink-0 disabled:opacity-30"
                title="Record Voice Note"
              >
                <Mic className="h-5 w-5" />
              </button>

              {/* Main composition line */}
              <input
                type="text"
                value={inputText}
                onChange={onInputChange}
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
                      min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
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
                disabled={(!inputText.trim() && attachments.length === 0) || isUploading || isRecording}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-1.5 md:p-2.5 rounded-xl transition shrink-0 cursor-pointer disabled:opacity-40 disabled:hover:bg-indigo-600"
              >
                {isUploading ? (
                  <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </>
  );
}
