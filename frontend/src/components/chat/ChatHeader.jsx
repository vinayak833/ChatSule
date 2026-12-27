import { ArrowLeft, Phone, Video, Search, Settings, X } from "lucide-react";

export default function ChatHeader({
  chatTitle,
  chatAvatar,
  isOtherOnline,
  statusCaption,
  activeConversation,
  otherParticipant,
  showSearch,
  setShowSearch,
  searchQuery,
  setSearchQuery,
  onBack,
  onVoiceCall,
  onVideoCall,
  onOpenGroupSettings
}) {
  return (
    <>
      <div className="h-16 border-b border-white/30 dark:border-white/10 glass-surface px-2.5 sm:px-4 md:px-6 flex items-center justify-between shrink-0 z-10 shadow-sm backdrop-blur-xl transition-colors duration-150">
        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 min-w-0">
          <button
            onClick={onBack}
            className="md:hidden p-2 hover:bg-white/40 dark:hover:bg-slate-800/50 rounded-xl text-slate-500 dark:text-slate-400 transition cursor-pointer shrink-0 btn-spring"
            title="Back to Chats"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="relative shrink-0">
            <img
              src={chatAvatar}
              alt={chatTitle}
              className="h-10 w-10 rounded-full object-cover border border-white/40 dark:border-white/10 bg-slate-100 dark:bg-slate-800 shadow-sm"
              referrerPolicy="no-referrer"
            />
            {activeConversation?.type === "direct" && isOtherOnline && (
              <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-sm" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{chatTitle}</h3>
            <p className={`text-[10px] uppercase tracking-wider font-semibold ${isOtherOnline ? "text-emerald-500 font-bold" : "text-slate-400 dark:text-slate-500"}`}>
              {statusCaption}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          {otherParticipant && activeConversation?.status === "accepted" && (
            <button
              onClick={onVoiceCall}
              className="text-slate-400 dark:text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 p-2 rounded-xl hover:bg-white/50 dark:hover:bg-slate-800/50 transition cursor-pointer shrink-0 btn-spring"
              title="Start Voice Call"
            >
              <Phone className="h-5 w-5" />
            </button>
          )}

          {otherParticipant && activeConversation?.status === "accepted" && (
            <button
              onClick={onVideoCall}
              className="text-slate-400 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 p-2 rounded-xl hover:bg-white/50 dark:hover:bg-slate-800/50 transition cursor-pointer shrink-0 btn-spring"
              title="Start Video Call"
            >
              <Video className="h-5 w-5" />
            </button>
          )}

          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-2 rounded-xl transition cursor-pointer btn-spring ${
              showSearch
                ? "bg-indigo-500/15 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                : "text-slate-400 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white/50 dark:hover:bg-slate-800/50"
            }`}
            title="Search Messages"
          >
            <Search className="h-5 w-5" />
          </button>

          {activeConversation?.type === "group" && (
            <button
              onClick={onOpenGroupSettings}
              className="text-slate-400 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-xl hover:bg-white/50 dark:hover:bg-slate-800/50 transition cursor-pointer btn-spring"
              title="Group Information"
            >
              <Settings className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {showSearch && (
        <div className="glass-surface border-b border-white/20 dark:border-white/10 px-3 sm:px-6 py-2.5 flex items-center gap-2.5 z-10 shrink-0 backdrop-blur-xl animate-in fade-in duration-150">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search keywords in this thread..."
            className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 outline-none placeholder-slate-400 dark:placeholder-slate-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 btn-spring p-1 rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
