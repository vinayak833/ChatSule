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
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/40">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Global Read Receipts</div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500">When off, your own seen ticks will never be broadcast over sockets</div>
          </div>
          <button
            type="button"
            onClick={() => handleTogglePrivacyPref("readReceiptsEnabled", !privacyPrefs.readReceiptsEnabled)}
            className={`w-11 h-6 rounded-full transition-colors relative flex items-center cursor-pointer ${privacyPrefs.readReceiptsEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
          >
            <span className={`h-4.5 w-4.5 rounded-full bg-white absolute transition-all ${privacyPrefs.readReceiptsEnabled ? "right-1" : "left-1"}`} />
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
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="everyone">Everyone</option>
            <option value="contacts">Contacts Only</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
      </div>

      {/* Block 2: Two-Factor (TOTP) Setup */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Two-Factor Authentication (TOTP)</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Increase account safety by requiring a temporary authenticator token on sign-ins</p>
          </div>
        </div>

        {twoFactorActive ? (
          <div className="space-y-4 pt-1">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-3">
              <Check className="h-5 w-5 text-emerald-600" />
              <div>
                <div className="text-xs font-bold text-emerald-800 dark:text-emerald-400">Two-Factor Authentication is Active</div>
                <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500 leading-none">Your identity is shielded. Backup codes can restore lost keys.</p>
              </div>
            </div>

            {backupCodes.length > 0 && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                  <span>🔑 Your 8-Digit Backup Codes (Store Safely!)</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(backupCodes.join("\n"));
                      showToast("Copied backup codes to clipboard");
                    }}
                    className="text-[10px] bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 px-2 py-1 rounded text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    Copy All
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono text-xs text-center">
                  {backupCodes.map((code, idx) => (
                    <div key={idx} className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-slate-800 dark:text-slate-200 select-all font-bold">
                      {code}
                    </div>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 select-none pt-1">
                  <input
                    type="checkbox"
                    checked={backupCodesSaved}
                    onChange={(e) => setBackupCodesSaved(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>I have safely written down or copied these codes.</span>
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleDisable2FA}
              className="w-full py-2 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 text-xs font-bold rounded-lg border border-rose-100 dark:border-rose-950/40 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              Deactivate Two-Factor Protection
            </button>
          </div>
        ) : (
          <div className="pt-2">
            {!qrCodeUrl ? (
              <button
                type="button"
                onClick={handleStartEnable2FA}
                disabled={isEnabling2FA}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isEnabling2FA ? "Contacting Authenticator Service..." : "Configure Two-Factor Authenticator"}
              </button>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800/50 space-y-4">
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                  Scan this QR code with Google Authenticator or Microsoft Authenticator, then submit the 6-digit verification code below:
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-6 p-4 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <img src={qrCodeUrl} alt="2FA QR Code" className="h-36 w-36 select-none bg-white p-1 rounded border" />
                  <div className="space-y-1.5 text-xs text-center sm:text-left">
                    <div className="font-bold text-slate-800 dark:text-slate-200">Manual Setup Key</div>
                    <code className="block font-mono text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded select-all font-bold tracking-wider">
                      {twoFactorSecret}
                    </code>
                    <p className="text-[10px] text-slate-400">Account: chat@{user?.name || "app"}</p>
                  </div>
                </div>

                <form onSubmit={handleVerify2FA} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    className="flex-1 text-center font-mono text-sm tracking-widest px-3 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50"
                    placeholder="000000"
                    required
                  />
                  <button
                    type="submit"
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    Verify Token
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Block 3: Blocked Users List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <UserMinus className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Blocked Users Registry</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Blocked users cannot exchange messages with you bidirectionally</p>
          </div>
        </div>

        {privacyPrefs.blockedUsers.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-800/50 select-none">
            No users in your block list
          </div>
        ) : (
          <div className="space-y-2">
            {privacyPrefs.blockedUsers.map((blocked) => (
              <div key={blocked.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2.5 overflow-hidden pr-4">
                  <img src={blocked.avatar} alt="blocked avatar" className="h-7 w-7 rounded-full bg-slate-100" />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{blocked.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleUnblockUser(blocked.id)}
                  className="text-[10px] font-bold px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 transition-colors cursor-pointer"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Block 4: Active Session Auditing */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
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
              className="text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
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
                className={`p-3 rounded-xl border flex items-start justify-between gap-4 ${
                  s.isCurrent
                    ? "bg-indigo-50/40 dark:bg-indigo-950/10 border-indigo-100 dark:border-indigo-900"
                    : "bg-slate-50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-800"
                }`}
              >
                <div className="flex gap-2.5">
                  <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-150 dark:border-slate-700/80 mt-0.5">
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
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 text-[8px] font-extrabold uppercase tracking-wide">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight font-mono">
                      IP: {s.ipAddress} • Last Active: {new Date(s.lastActiveAt).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                {!s.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="p-1 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:bg-rose-950/20 transition-all shrink-0 cursor-pointer"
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
