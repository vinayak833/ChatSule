import React from "react";
import { getAnimalAvatar } from "../../utils/avatar.js";
import {
  Upload,
  RefreshCw,
  Trash2,
  Check,
  Mail,
  KeyRound,
  AlertTriangle,
  Lock,
  ShieldAlert
} from "lucide-react";

export default function ProfileTab({
  user,
  name,
  setName,
  avatar,
  bio,
  setBio,
  isUpdatingProfile,
  isUploadingAvatar,
  handleFileSelected,
  handleRemoveAvatar,
  handleSaveProfile,
  newEmail,
  setNewEmail,
  isSendingEmailRequest,
  emailVerificationSentLink,
  handleRequestEmailChange,
  showToast,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewPassword,
  confirmNewPassword,
  setConfirmNewPassword,
  isChangingPassword,
  passError,
  handleChangePassword,
  handleDeactivate,
  handleDeleteAccount
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Your Profile</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Modify your presence details, email address & password hash</p>
      </div>

      {/* Form 1: Identity */}
      <form onSubmit={handleSaveProfile} className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-5">
        <div className="flex items-center gap-5 pb-4 border-b border-white/20 dark:border-white/10">
          <img
            src={avatar || getAnimalAvatar(name || "default")}
            alt="avatar"
            className="h-16 w-16 rounded-full object-cover border border-white/40 dark:border-white/10 bg-slate-100 shrink-0 shadow-sm"
          />
          <div className="space-y-2 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Profile Image</div>
            <div className="grid grid-cols-2 gap-3 max-w-sm w-full">
              <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 btn-cobalt btn-spring disabled:opacity-50 text-white text-xs font-bold rounded-xl cursor-pointer transition shadow-md shadow-indigo-500/20 h-10 select-none">
                {isUploadingAvatar ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span className="truncate">{isUploadingAvatar ? "Uploading..." : "Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploadingAvatar}
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </label>
              {avatar ? (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 glass-surface hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition border border-rose-500/20 h-10 select-none cursor-pointer btn-spring"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="truncate">Remove Photo</span>
                </button>
              ) : (
                <div className="flex items-center justify-center border border-dashed border-white/30 dark:border-white/10 text-slate-400 dark:text-slate-500 text-[10px] font-semibold rounded-xl h-10 select-none glass-surface">
                  No Custom Photo
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status Bio / Message</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all h-20 resize-none"
              placeholder="Write a custom status bio..."
              maxLength={250}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isUpdatingProfile}
          className="w-full py-2.5 btn-cobalt btn-spring text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-md shadow-indigo-500/20 cursor-pointer"
        >
          {isUpdatingProfile ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Save Profile Changes</span>
        </button>
      </form>

      {/* Form 2: Email Change */}
      <form onSubmit={handleRequestEmailChange} className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <Mail className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Change Email Address</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Requires verification links for developers before swapping addresses</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Current Email</label>
            <div className="text-sm px-3.5 py-2.5 rounded-xl glass-surface border border-white/20 dark:border-white/10 text-slate-500 select-all truncate">{user?.email}</div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">New Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all"
              placeholder="new@email.com"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSendingEmailRequest}
          className="w-full py-2.5 glass-surface border border-white/30 dark:border-white/10 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition flex items-center justify-center gap-1.5 disabled:opacity-50 btn-spring shadow-xs"
        >
          {isSendingEmailRequest ? <RefreshCw className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          <span>Request Verification Link</span>
        </button>

        {/* Dev confirmation helper */}
        {emailVerificationSentLink && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 space-y-1.5 text-xs backdrop-blur-md">
            <div className="font-bold flex items-center gap-1">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Dev Mock Verification Link</span>
            </div>
            <p className="leading-tight text-[11px] text-amber-600 dark:text-amber-400">Copy & open this link in your browser to verify instantly:</p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={emailVerificationSentLink}
                className="flex-1 text-[11px] font-mono px-2 py-1.5 rounded-xl glass-surface border border-white/20 text-amber-900 dark:text-amber-200"
                onClick={(e) => e.target.select()}
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(emailVerificationSentLink);
                  showToast("Copied verification link!");
                }}
                className="px-3 py-1 bg-amber-600 text-white rounded-xl text-[10px] font-bold hover:bg-amber-700 shrink-0 btn-spring shadow-xs"
              >
                Copy
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Form 3: Password Changes */}
      <form onSubmit={handleChangePassword} className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Change Password</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Must meet complexity validation rules; signs out other active tabs</p>
          </div>
        </div>

        {passError && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
            {passError}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all"
                placeholder="Min 8 chars, 1 number, 1 symbol"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl glass-input outline-none text-slate-900 dark:text-white transition-all"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isChangingPassword}
          className="w-full py-2.5 btn-cobalt btn-spring text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-md shadow-indigo-500/20 cursor-pointer"
        >
          {isChangingPassword ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Confirm Password Change</span>
        </button>
      </form>

      {/* Form 4: Deactivation */}
      <div className="glass-surface border border-rose-500/20 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-rose-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">Deactivate or Delete Account</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Temporary soft deactivation (recoverable by logging in again) or permanent hard purging</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleDeactivate}
            className="flex-1 py-2.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-700 dark:text-rose-400 text-xs font-bold rounded-xl transition cursor-pointer btn-spring"
          >
            Deactivate Account (Recoverable)
          </button>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-rose-600/20 cursor-pointer btn-spring"
          >
            Permanently Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
