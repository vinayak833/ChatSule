import { Pin } from "lucide-react";

export default function PinnedMessagesBanner({ pinnedMsgIds, messages, onJumpToMessage }) {
  if (!pinnedMsgIds || pinnedMsgIds.length === 0) return null;

  return (
    <div className="glass-surface border-b border-white/20 dark:border-white/10 px-6 py-2 flex items-center justify-between z-10 shrink-0 backdrop-blur-md">
      <div className="flex items-center gap-2 min-w-0">
        <Pin className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 rotate-45 shrink-0 fill-indigo-600/30" />
        <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 tracking-wider uppercase shrink-0">
          Pinned Message ({pinnedMsgIds.length}):
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none min-w-0">
          {pinnedMsgIds.map((pid, idx) => {
            const pinMsg = messages.find((m) => m.id === pid);
            let textSnippet = "View pinned thread...";
            if (pinMsg) {
              let raw = pinMsg.content || "Attachment";
              if (raw.startsWith('{"replyTo":')) {
                try {
                  raw = JSON.parse(raw).text;
                } catch {
                  // Fallback
                }
              }
              textSnippet = raw.length > 25 ? raw.slice(0, 25) + "..." : raw;
            }
            return (
              <button
                key={pid}
                onClick={() => onJumpToMessage(pid)}
                className="py-1 px-2.5 glass-surface text-[10px] font-semibold text-slate-700 dark:text-slate-300 rounded-lg border border-white/30 dark:border-white/10 hover:border-indigo-400/50 transition truncate max-w-[150px] shrink-0 btn-spring shadow-xs"
              >
                #{idx + 1}: {textSnippet}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
