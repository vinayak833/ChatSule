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
      <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-5">
        <div className="flex items-center gap-5 pb-4 border-b border-slate-100 dark:border-slate-800/40">
          <img
            src={avatar || getAnimalAvatar(name || "default")}
            alt="avatar"
            className="h-16 w-16 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100 shrink-0"
          />
          <div className="space-y-2 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Profile Image</div>
            <div className="grid grid-cols-2 gap-3 max-w-sm w-full">
              <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl cursor-pointer transition shadow-sm h-10 select-none border border-transparent">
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
                  className="flex items-center justify-center gap-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700/80 dark:text-rose-400 text-rose-600 text-xs font-bold rounded-xl transition border border-slate-200 dark:border-slate-700 h-10 select-none cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="truncate">Remove Photo</span>
                </button>
              ) : (
                <div className="flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 text-[10px] font-semibold rounded-xl h-10 select-none bg-slate-50/50 dark:bg-slate-900/30">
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
              className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status Bio / Message</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all h-20 resize-none"
              placeholder="Write a custom status bio..."
              maxLength={250}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isUpdatingProfile}
          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:bg-indigo-400"
        >
          {isUpdatingProfile ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Save Profile Changes</span>
        </button>
      </form>

      {/* Form 2: Email Change */}
      <form onSubmit={handleRequestEmailChange} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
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
            <div className="text-sm px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 border border-transparent select-all truncate">{user?.email}</div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">New Email</label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all"
              placeholder="new@email.com"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSendingEmailRequest}
          className="w-full py-2 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 text-indigo-600 dark:text-indigo-400 font-semibold text-xs rounded-lg hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {isSendingEmailRequest ? <RefreshCw className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          <span>Request Verification Link</span>
        </button>

        {/* Dev confirmation helper */}
        {emailVerificationSentLink && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 text-amber-800 dark:text-amber-400 space-y-1.5 text-xs">
            <div className="font-bold flex items-center gap-1">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Dev Mock Verification Link</span>
            </div>
            <p className="leading-tight text-[11px] text-amber-600 dark:text-amber-500">Copy & open this link in your browser to verify instantly:</p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={emailVerificationSentLink}
                className="flex-1 text-[11px] font-mono px-2 py-1 rounded bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-900"
                onClick={(e) => e.target.select()}
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(emailVerificationSentLink);
                  showToast("Copied verification link!");
                }}
                className="px-2 py-1 bg-amber-600 text-white rounded text-[10px] font-semibold hover:bg-amber-700 shrink-0"
              >
                Copy
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Form 3: Password Changes */}
      <form onSubmit={handleChangePassword} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <Lock className="h-5 w-5 text-indigo-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Change Password</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Must meet complexity validation rules; signs out other active tabs</p>
          </div>
        </div>

        {passError && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-medium">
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
              className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all"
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
                className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all"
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
                className="w-full text-sm px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-slate-50 transition-all"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isChangingPassword}
          className="w-full py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {isChangingPassword ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          <span>Confirm Password Change</span>
        </button>
      </form>

      {/* Form 4: Deactivation */}
      <div className="bg-rose-50/50 dark:bg-rose-950/10 rounded-2xl p-6 border border-rose-100 dark:border-rose-950/40 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-rose-500 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-700 dark:text-rose-400">Deactivate or Delete Account</h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Temporary soft deactivation (recoverable by logging in again) or permanent hard purging</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={handleDeactivate}
            className="flex-1 py-2 bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/40 hover:bg-rose-100 text-rose-700 dark:text-rose-400 text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Deactivate Account (Recoverable)
          </button>
          <button
            type="button"
            onClick={handleDeleteAccount}
            className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors shadow cursor-pointer"
          >
            Permanently Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}
