import React from "react";
import {
  Shield,
  Check,
  UserMinus,
  Laptop,
  Smartphone,
  Trash2,
  RefreshCw
} from "lucide-react";

export default function PrivacyTab({
  user,
  privacyPrefs,
  handleTogglePrivacyPref,
  handleChangeLastSeen,
  twoFactorActive,
  qrCodeUrl,
  twoFactorSecret,
  totpCode,
  setTotpCode,
  backupCodes,
  backupCodesSaved,
  setBackupCodesSaved,
  isEnabling2FA,
  handleStartEnable2FA,
  handleVerify2FA,
  handleDisable2FA,
  handleUnblockUser,
  sessions,
  isLoadingSessions,
  handleRevokeSession,
  handleRevokeAllSessions,
  showToast
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Privacy & Security</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Protect account boundaries with 2FA, session list auditing & bidirection block constraints</p>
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

      {/* Block 2: Two-Factor (TOTP) Setup */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Two-Factor Authentication (TOTP)</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Increase account safety by requiring a temporary authenticator token on sign-ins</p>
          </div>
        </div>

        {twoFactorActive ? (
          <div className="space-y-4 pt-1">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-md flex items-center gap-3">
              <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-400">Two-Factor Authentication is Active</div>
                <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500 leading-none">Your identity is shielded. Backup codes can restore lost keys.</p>
              </div>
            </div>

            {backupCodes.length > 0 && (
              <div className="p-4 rounded-2xl glass-surface border border-white/30 dark:border-white/10 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span>🔑 Your 8-Digit Backup Codes (Store Safely!)</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(backupCodes.join("\n"));
                      showToast("Copied backup codes to clipboard");
                    }}
                    className="text-[10px] glass-surface hover:bg-white/60 dark:hover:bg-slate-700/60 px-2.5 py-1 rounded-lg text-slate-700 dark:text-slate-200 font-bold cursor-pointer btn-spring"
                  >
                    Copy All
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono text-xs text-center">
                  {backupCodes.map((code, idx) => (
                    <div key={idx} className="p-2 rounded-xl glass-surface border border-white/20 text-slate-800 dark:text-slate-200 select-all font-bold">
                      {code}
                    </div>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 select-none pt-1">
                  <input
                    type="checkbox"
                    checked={backupCodesSaved}
                    onChange={(e) => setBackupCodesSaved(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>I have stored these backup codes in a secure credential vault</span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleDisable2FA}
              className="py-2.5 px-4 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition cursor-pointer btn-spring"
            >
              Disable Two-Factor Authentication
            </button>
          </div>
        ) : qrCodeUrl ? (
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl glass-surface border border-white/30 dark:border-white/10">
              <img src={qrCodeUrl} alt="2FA QR Code" className="h-32 w-32 rounded-xl border border-white/30 dark:border-white/10 shadow-sm" />
              <div className="text-xs space-y-1.5 flex-1">
                <div className="font-bold text-slate-800 dark:text-slate-200">Scan via Authenticator App</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Scan this QR code using Google Authenticator, Authy, or 1Password. Alternatively, enter secret key manually:
                </p>
                <code className="block p-1.5 rounded-lg bg-black/5 dark:bg-white/5 font-mono text-[10px] text-indigo-600 dark:text-indigo-400 select-all font-bold break-all">
                  {twoFactorSecret}
                </code>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit auth code"
                maxLength={6}
                className="w-40 text-center font-mono text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none font-bold"
              />
              <button
                type="button"
                onClick={handleVerify2FA}
                disabled={totpCode.length !== 6 || isEnabling2FA}
                className="px-4 py-2.5 btn-cobalt btn-spring text-white text-xs font-bold rounded-xl transition disabled:opacity-50 cursor-pointer shadow-md shadow-indigo-500/20"
              >
                {isEnabling2FA ? "Activating..." : "Verify & Enable 2FA"}
              </button>
            </div>
          </div>
        ) : (
          <div className="pt-2">
            <button
              type="button"
              onClick={handleStartEnable2FA}
              className="py-2.5 px-4 btn-cobalt btn-spring text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md shadow-indigo-500/20"
            >
              Start Two-Factor Configuration
            </button>
          </div>
        )}
      </div>

      {/* Block 3: Blocked Users List */}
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

      {/* Block 4: Active Session Auditing */}
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Laptop className="h-5 w-5 text-indigo-500 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Active Device Sessions</h3>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Manage and audit all browser tabs & hardware endpoints signed in</p>
            </div>
          </div>
          {sessions.length > 1 && (
            <button
              type="button"
              onClick={handleRevokeAllSessions}
              className="text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer btn-spring"
            >
              Sign Out All Others
            </button>
          )}
        </div>

        {isLoadingSessions ? (
          <div className="p-8 text-center text-xs text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin mx-auto mb-2 text-indigo-500" />
            Fetching sessions list...
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div
                key={s.id}
                className={`p-3 rounded-2xl border flex items-start justify-between gap-4 glass-surface transition ${
                  s.isCurrent
                    ? "border-indigo-500/40 bg-gradient-to-r from-blue-600/10 via-indigo-600/15 to-indigo-600/10 shadow-sm"
                    : "border-white/20 dark:border-white/10"
                }`}
              >
                <div className="flex gap-2.5">
                  <div className="p-2 rounded-xl glass-surface border border-white/30 dark:border-white/10 mt-0.5 shadow-xs">
                    {s.deviceInfo.toLowerCase().includes("mobi") ? (
                      <Smartphone className="h-4 w-4 text-slate-500" />
                    ) : (
                      <Laptop className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                  <div className="text-xs overflow-hidden">
                    <div className="font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                      <span className="truncate">{s.deviceInfo}</span>
                      {s.isCurrent && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-[8px] font-extrabold uppercase tracking-wide">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight font-mono mt-0.5">
                      IP: {s.ipAddress} • Last Active: {new Date(s.lastActiveAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="p-1.5 hover:bg-rose-500/10 rounded-xl text-slate-400 hover:text-rose-600 dark:hover:bg-rose-950/20 transition-all shrink-0 cursor-pointer btn-spring"
                    title="Sign Out Session"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
