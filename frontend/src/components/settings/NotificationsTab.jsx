import React from "react";
import { VolumeX } from "lucide-react";

export default function NotificationsTab({
  notifPrefs,
  setNotifPrefs,
  handleToggleNotifPref,
  pushPermission,
  handleRequestPushPermission,
  getAuthHeader,
  showToast
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Notification Settings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Configure desktop alerts, sound controls, and muted conversation states</p>
      </div>

      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-5">
        <div className="space-y-4">
          {/* Toggle 1: Global Toggle */}
          <div className="flex items-center justify-between pb-4 border-b border-white/20 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Global In-App Notifications</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">Toggles all browser/desktop alert overlays inside the app</div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifPref("notificationsEnabled", !notifPrefs.notificationsEnabled)}
              className={`w-12 h-6.5 rounded-full transition-all relative flex items-center cursor-pointer btn-spring shadow-inner ${notifPrefs.notificationsEnabled ? "bg-gradient-to-r from-blue-600 to-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`h-5 w-5 rounded-full bg-white shadow-md absolute transition-all duration-200 ${notifPrefs.notificationsEnabled ? "right-1" : "left-1"}`} />
            </button>
          </div>

          {/* Toggle 2: Sounds */}
          <div className="flex items-center justify-between pb-4 border-b border-white/20 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Alert Sound on Messages</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">Play a discrete chime sound whenever a new message is received</div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifPref("soundEnabled", !notifPrefs.soundEnabled)}
              className={`w-12 h-6.5 rounded-full transition-all relative flex items-center cursor-pointer btn-spring shadow-inner ${notifPrefs.soundEnabled ? "bg-gradient-to-r from-blue-600 to-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`h-5 w-5 rounded-full bg-white shadow-md absolute transition-all duration-200 ${notifPrefs.soundEnabled ? "right-1" : "left-1"}`} />
            </button>
          </div>

          {/* Toggle 3: Notification Preview */}
          <div className="flex items-center justify-between pb-4 border-b border-white/20 dark:border-white/10">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Show Message Preview Content</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">Disable this to hide message details (displays generic "New Message")</div>
            </div>
            <button
              type="button"
              onClick={() => handleToggleNotifPref("notificationPreviewEnabled", !notifPrefs.notificationPreviewEnabled)}
              className={`w-12 h-6.5 rounded-full transition-all relative flex items-center cursor-pointer btn-spring shadow-inner ${notifPrefs.notificationPreviewEnabled ? "bg-gradient-to-r from-blue-600 to-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`h-5 w-5 rounded-full bg-white shadow-md absolute transition-all duration-200 ${notifPrefs.notificationPreviewEnabled ? "right-1" : "left-1"}`} />
            </button>
          </div>

          {/* Desktop Push Permissions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-50">System-Level Push Notifications</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">
                Current Permission Status: <strong className="capitalize">{pushPermission}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRequestPushPermission}
              className="text-xs font-bold px-4 py-2 rounded-xl glass-surface border border-white/30 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800/60 transition cursor-pointer btn-spring shadow-xs"
            >
              Request Desktop Authorization
            </button>
          </div>
        </div>
      </div>

      {/* Per-Conversation Mutes */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <VolumeX className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Muted Conversations List</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">These rooms will bypass sounds & badge counts until unmuted</p>
          </div>
        </div>

        {notifPrefs.mutedConversations.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 glass-surface rounded-2xl border border-dashed border-white/30 dark:border-white/10 select-none">
            No active conversations currently muted
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {notifPrefs.mutedConversations.map((m, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-2xl glass-surface border border-white/20 dark:border-white/10">
                <div className="text-xs overflow-hidden truncate flex-1 pr-4">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Conversation #{m.conversation.slice(-6)}</span>
                  <span className="block text-[10px] text-slate-400">Muted Until: {new Date(m.mutedUntil).toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch("/api/settings/notifications/mute", {
                        method: "POST",
                        headers: { "Content-Type": "application/json", ...getAuthHeader() },
                        body: JSON.stringify({ conversationId: m.conversation, duration: "unmute" })
                      });
                      const data = await res.json();
                      if (data.success) {
                        setNotifPrefs((prev) => ({ ...prev, mutedConversations: data.mutedConversations }));
                        showToast("Conversation unmuted successfully.");
                      }
                    } catch {
                      showToast("Unmute action failed", "error");
                    }
                  }}
                  className="text-[10px] font-bold px-3 py-1.5 rounded-xl glass-surface hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-950/20 text-slate-600 dark:text-slate-300 transition cursor-pointer btn-spring"
                >
                  Unmute
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
