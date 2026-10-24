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
      <div className="h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900 px-4 md:px-6 flex items-center justify-between shrink-0 z-10 shadow-sm transition-colors duration-150">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          <button
            onClick={onBack}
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
            {activeConversation?.type === "direct" && isOtherOnline && (
              <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
            )}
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
              onClick={onVoiceCall}
              className="text-slate-400 dark:text-slate-500 hover:text-emerald-500 dark:hover:text-emerald-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              title="Start Voice Call"
            >
              <Phone className="h-5 w-5" />
            </button>
          )}

          {otherParticipant && activeConversation?.status === "accepted" && (
            <button
              onClick={onVideoCall}
              className="text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              title="Start Video Call"
            >
              <Video className="h-5 w-5" />
            </button>
          )}

          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-2 rounded-lg transition cursor-pointer ${
              showSearch
                ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400"
                : "text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
            }`}
            title="Search Messages"
          >
            <Search className="h-5 w-5" />
          </button>

          {activeConversation?.type === "group" && (
            <button
              onClick={onOpenGroupSettings}
              className="text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Group Information"
            >
              <Settings className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {showSearch && (
        <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800/80 px-6 py-2.5 flex items-center gap-2.5 z-10 shrink-0 animate-fade-in">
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
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
