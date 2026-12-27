import React from "react";
import { UserMinus } from "lucide-react";

export default function PrivacyTab({
  privacyPrefs,
  handleTogglePrivacyPref,
  handleChangeLastSeen,
  handleUnblockUser
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Privacy & Security</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Manage read receipts, last seen visibility & blocked users</p>
      </div>

      {/* Block 1: Read receipts and seen status */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/20 dark:border-white/10">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Global Read Receipts</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500">When off, your own seen ticks will never be broadcast over sockets</div>
          </div>
          <button
            type="button"
            onClick={() => handleTogglePrivacyPref("readReceiptsEnabled", !privacyPrefs.readReceiptsEnabled)}
            className={`w-12 h-6.5 rounded-full transition-all relative flex items-center cursor-pointer btn-spring shadow-inner ${privacyPrefs.readReceiptsEnabled ? "bg-gradient-to-r from-blue-600 to-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
          >
            <span className={`h-5 w-5 rounded-full bg-white shadow-md absolute transition-all duration-200 ${privacyPrefs.readReceiptsEnabled ? "right-1" : "left-1"}`} />
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Last Seen Timestamp Visibility</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500">Determine who is authorized to inspect your online status times</div>
          </div>
          <select
            value={privacyPrefs.lastSeenVisibility}
            onChange={(e) => handleChangeLastSeen(e.target.value)}
            className="text-xs px-3.5 py-2 rounded-xl glass-input font-bold focus:outline-none text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="everyone">Everyone</option>
            <option value="contacts">Contacts Only</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
      </div>

      {/* Block 2: Blocked Users List */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <UserMinus className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Blocked Users Registry</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Blocked users cannot exchange messages with you bidirectionally</p>
          </div>
        </div>

        {privacyPrefs.blockedUsers.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 glass-surface rounded-2xl border border-dashed border-white/30 dark:border-white/10 select-none">
            No users in your block list
          </div>
        ) : (
          <div className="space-y-2">
            {privacyPrefs.blockedUsers.map((blocked) => (
              <div key={blocked.id} className="flex items-center justify-between p-3 rounded-2xl glass-surface border border-white/20 dark:border-white/10">
                <div className="flex items-center gap-2.5 overflow-hidden pr-4">
                  <img src={blocked.avatar} alt="blocked avatar" className="h-7 w-7 rounded-full bg-slate-100 border border-white/40 dark:border-white/10 shadow-sm" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{blocked.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblockUser(blocked.id)}
                  className="text-[10px] font-bold px-3 py-1.5 rounded-xl glass-surface hover:bg-white/60 dark:hover:bg-slate-700/60 text-indigo-600 dark:text-indigo-400 transition cursor-pointer btn-spring shadow-xs"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
