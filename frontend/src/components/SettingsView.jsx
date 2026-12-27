import { useState, useEffect } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useUIStore } from "../store/uiStore.js";
import { motion, AnimatePresence } from "motion/react";
import ImageCropperModal from "./ImageCropperModal.jsx";
import { getAnimalAvatar } from "../utils/avatar.js";
import ProfileTab from "./settings/ProfileTab.jsx";
import NotificationsTab from "./settings/NotificationsTab.jsx";
import PrivacyTab from "./settings/PrivacyTab.jsx";
import AppearanceTab from "./settings/AppearanceTab.jsx";
import DataTab from "./settings/DataTab.jsx";
import {
  ArrowLeft,
  User as UserIcon,
  Bell,
  Shield,
  Palette,
  HardDrive,
  LogOut,
  Check
} from "lucide-react";

export default function SettingsView() {
  const { user, token, updateUserInStore, logout, getAuthHeader } = useAuthStore();
  const { setSettingsOpen } = useUIStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Profile Tab state
  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [cropperOpen, setCropperOpen] = useState(false);
  const [selectedImageSrc, setSelectedImageSrc] = useState("");
  const [bio, setBio] = useState(user?.bio || "");
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [isSendingEmailRequest, setIsSendingEmailRequest] = useState(false);
  const [emailVerificationSentLink, setEmailVerificationSentLink] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passError, setPassError] = useState("");

  // Notifications Tab state
  const [notifPrefs, setNotifPrefs] = useState({
    notificationsEnabled: true,
    notificationPreviewEnabled: true,
    soundEnabled: true,
    mutedConversations: []
  });
  const [pushPermission, setPushPermission] = useState("default");

  // Privacy Tab state
  const [privacyPrefs, setPrivacyPrefs] = useState({
    readReceiptsEnabled: true,
    lastSeenVisibility: "everyone",
    blockedUsers: []
  });
  const [twoFactorActive, setTwoFactorActive] = useState(false);
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [backupCodesSaved, setBackupCodesSaved] = useState(false);
  const [isEnabling2FA, setIsEnabling2FA] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);

  // Appearance Tab state
  const [themePref, setThemePref] = useState("light");
  const [accentColor, setAccentColor] = useState("indigo");
  const [fontSize, setFontSize] = useState("medium");

  // Data Tab state
  const [autoDownload, setAutoDownload] = useState(true);

  useEffect(() => {
    if (!token) return;

    fetch("/api/settings/notifications", { headers: getAuthHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setNotifPrefs(data.notifications);
          const ui = useUIStore.getState();
          if (data.notifications.notificationsEnabled !== undefined) {
            ui.setNotificationsEnabled(data.notifications.notificationsEnabled);
          }
          if (data.notifications.notificationPreviewEnabled !== undefined) {
            ui.setNotificationPreviewEnabled(data.notifications.notificationPreviewEnabled);
          }
          if (data.notifications.soundEnabled !== undefined) {
            ui.setSoundEnabled(data.notifications.soundEnabled);
          }
        }
      });

    fetch("/api/settings/privacy", { headers: getAuthHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setPrivacyPrefs({
            readReceiptsEnabled: data.readReceiptsEnabled,
            lastSeenVisibility: data.lastSeenVisibility,
            blockedUsers: data.blockedUsers
          });
        }
      });

    fetch("/api/settings/appearance", { headers: getAuthHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setThemePref(data.appearance.theme);
          setAccentColor(data.appearance.accentColor || "indigo");
          setFontSize(data.appearance.fontSize);

          const ui = useUIStore.getState();
          ui.setThemePref(data.appearance.theme);
          ui.setAccentColor(data.appearance.accentColor || "indigo");
          ui.setFontSize(data.appearance.fontSize);
        }
      });

    fetch("/api/settings/data", { headers: getAuthHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setAutoDownload(data.autoDownloadMedia);
      });

    fetchSessions();

    if (user) {
      setTwoFactorActive(!!user.twoFactorEnabled);
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      setPushPermission(Notification.permission);
    }
  }, [token, user]);

  const fetchSessions = () => {
    setIsLoadingSessions(true);
    fetch("/api/settings/sessions", { headers: getAuthHeader() })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSessions(data.sessions);
        setIsLoadingSessions(false);
      })
      .catch(() => setIsLoadingSessions(false));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const res = await fetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ name, avatar, bio })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to update profile");
      updateUserInStore(data.user);
      showToast("Profile updated successfully!");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleFileSelected = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToast("File size is too large (max 10MB)", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImageSrc(reader.result);
      setCropperOpen(true);
      e.target.value = "";
    };
    reader.readAsDataURL(file);
  };

  const handleCropperConfirm = async (croppedFile) => {
    setIsUploadingAvatar(true);
    const formData = new FormData();
    formData.append("file", croppedFile);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { ...getAuthHeader() },
        body: formData
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to upload avatar");
      setAvatar(data.url);
      setCropperOpen(false);
      showToast("Avatar uploaded successfully. Click 'Save Profile Changes' to apply!", "success");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatar("");
    showToast("Profile picture cleared. Click 'Save Profile Changes' to apply!");
  };

  const handleRequestEmailChange = async (e) => {
    e.preventDefault();
    if (!newEmail) return;
    setIsSendingEmailRequest(true);
    try {
      const res = await fetch("/api/settings/email/request-change", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ newEmail })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to send verification request");
      if (data.confirmLink) {
        setEmailVerificationSentLink(data.confirmLink);
      }
      showToast("Verification email sent successfully!");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsSendingEmailRequest(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassError("");
    if (newPassword !== confirmNewPassword) {
      setPassError("New passwords do not match");
      return;
    }
    if (newPassword.length < 8) {
      setPassError("Password must be at least 8 characters long");
      return;
    }
    if (!/[0-9]/.test(newPassword)) {
      setPassError("Password must contain at least one number");
      return;
    }
    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      setPassError("Password must contain at least one special character");
      return;
    }
    setIsChangingPassword(true);
    try {
      const res = await fetch("/api/settings/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to change password");
      showToast("Password updated successfully. Other devices logged out.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      fetchSessions();
    } catch (err) {
      setPassError(err.message);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleToggleNotifPref = async (key, val) => {
    const next = { ...notifPrefs, [key]: val };
    setNotifPrefs(next);

    const ui = useUIStore.getState();
    if (key === "notificationsEnabled") ui.setNotificationsEnabled(val);
    if (key === "notificationPreviewEnabled") ui.setNotificationPreviewEnabled(val);
    if (key === "soundEnabled") ui.setSoundEnabled(val);

    try {
      await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify(next)
      });
    } catch {
      showToast("Failed to save preference", "error");
    }
  };

  const handleRequestPushPermission = async () => {
    if (!("Notification" in window)) {
      showToast("Desktop notifications are not supported in this browser.", "error");
      return;
    }
    const perm = await Notification.requestPermission();
    setPushPermission(perm);
    if (perm === "granted") {
      showToast("Push notifications enabled!");
    }
  };

  const handleTogglePrivacyPref = async (key, val) => {
    const next = { ...privacyPrefs, [key]: val };
    setPrivacyPrefs(next);
    try {
      await fetch("/api/settings/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify(next)
      });
    } catch {
      showToast("Failed to save preference", "error");
    }
  };

  const handleChangeLastSeen = async (val) => {
    setPrivacyPrefs((prev) => ({ ...prev, lastSeenVisibility: val }));
    try {
      await fetch("/api/settings/privacy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ lastSeenVisibility: val })
      });
      showToast("Last seen setting updated");
    } catch {
      showToast("Failed to update last seen visibility", "error");
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      const res = await fetch("/api/settings/privacy/unblock", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setPrivacyPrefs((prev) => ({
        ...prev,
        blockedUsers: prev.blockedUsers.filter((u) => u.id !== userId)
      }));
      showToast("User unblocked successfully!");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleStartEnable2FA = async () => {
    setIsEnabling2FA(true);
    try {
      const res = await fetch("/api/settings/2fa/enable", {
        method: "POST",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (data.success) {
        setTwoFactorSecret(data.secret);
        setQrCodeUrl(data.qrCodeUrl);
      }
    } catch {
      showToast("Failed to load 2FA configuration", "error");
    } finally {
      setIsEnabling2FA(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/settings/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ code: totpCode, secret: twoFactorSecret })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed verification");
      setBackupCodes(data.backupCodes);
      setTwoFactorActive(true);
      showToast("Two-Factor Authentication activated!");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm("Are you sure you want to disable Two-Factor Authentication? Your account will be less secure.")) return;
    try {
      const res = await fetch("/api/settings/2fa/disable", {
        method: "POST",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (data.success) {
        setTwoFactorActive(false);
        setTwoFactorSecret("");
        setQrCodeUrl("");
        setTotpCode("");
        setBackupCodes([]);
        setBackupCodesSaved(false);
        showToast("Two-Factor Authentication disabled.");
      }
    } catch {
      showToast("Failed to disable 2FA", "error");
    }
  };

  const handleRevokeSession = async (id) => {
    try {
      const res = await fetch(`/api/settings/sessions/${id}`, {
        method: "DELETE",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      showToast("Session revoked successfully.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!confirm("Are you sure you want to sign out of all other active sessions?")) return;
    try {
      const res = await fetch("/api/settings/sessions", {
        method: "DELETE",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (data.success) {
        showToast("All other sessions signed out.");
        fetchSessions();
      }
    } catch {
      showToast("Failed to revoke other sessions", "error");
    }
  };

  const handleToggleTheme = (theme) => {
    setThemePref(theme);
    useUIStore.getState().setThemePref(theme);
    fetch("/api/settings/appearance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({ theme })
    });
  };

  const handleSelectAccent = (color) => {
    setAccentColor(color);
    useUIStore.getState().setAccentColor(color);
    fetch("/api/settings/appearance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({ accentColor: color })
    });
    showToast(`Accent color changed to ${color}`);
  };

  const handleSelectFontSize = (size) => {
    setFontSize(size);
    useUIStore.getState().setFontSize(size);
    fetch("/api/settings/appearance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...getAuthHeader() },
      body: JSON.stringify({ fontSize: size })
    });
    showToast(`Font size changed to ${size}`);
  };

  const handleExportHistory = () => {
    showToast("Preparing your export...");
    const link = document.createElement("a");
    link.href = "/api/settings/export";
    link.setAttribute("download", "chat-history-export.json");
    fetch("/api/settings/export", { headers: getAuthHeader() })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to export history.");
        return res.blob();
      })
      .then((blob) => {
        const url = window.URL.createObjectURL(blob);
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Export downloaded successfully!");
      })
      .catch((err) => showToast(err.message, "error"));
  };

  const handleClearCache = () => {
    if (!confirm("Are you sure you want to clear your local storage and cached media? This will reset local client-only configurations.")) return;
    localStorage.clear();
    showToast("Local cache cleared successfully!");
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  const handleDeactivate = async () => {
    if (!confirm("Deactivating your account will sign you out of all sessions. You can reactivate by simply logging back in later. Do you want to proceed?")) return;
    try {
      const res = await fetch("/api/settings/deactivate", {
        method: "POST",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        logout();
      }
    } catch {
      showToast("Failed to deactivate account", "error");
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = prompt("WARNING: Permanent account deletion is irreversible. Your messages, conversations, and account records will be permanently purged.\n\nType DELETE below to confirm:");
    if (confirmation !== "DELETE") {
      showToast("Deletions require exact word confirmation", "error");
      return;
    }
    try {
      const res = await fetch("/api/settings/account", {
        method: "DELETE",
        headers: getAuthHeader()
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message);
        logout();
      }
    } catch {
      showToast("Failed to delete account", "error");
    }
  };

  return (
    <div className="h-full w-full bg-transparent flex flex-col min-h-0 text-slate-800 dark:text-slate-200 antialiased font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-12 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 border font-medium text-sm text-white backdrop-blur-xl ${
              toast.type === "success" ? "bg-emerald-600/90 border-emerald-400/40" : "bg-rose-600/90 border-rose-400/40"
            }`}
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Panel */}
      <div className="h-16 border-b border-white/30 dark:border-white/10 glass-surface shrink-0 px-3 sm:px-6 flex items-center justify-between gap-2 shadow-sm select-none backdrop-blur-xl">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => setSettingsOpen(false)}
            className="p-2 hover:bg-white/40 dark:hover:bg-slate-800/50 rounded-xl text-slate-500 dark:text-slate-400 transition cursor-pointer shrink-0 btn-spring"
            title="Go Back to Chat"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">System Settings</h1>
            <p className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 leading-none truncate">Configure profile preferences, security parameters & themes</p>
          </div>
        </div>
        <button
          onClick={() => setSettingsOpen(false)}
          className="text-xs font-semibold px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl glass-surface border border-white/30 dark:border-white/10 text-indigo-600 dark:text-indigo-400 hover:bg-white/60 dark:hover:bg-slate-800/60 transition cursor-pointer shrink-0 btn-spring shadow-xs"
        >
          <span className="sm:hidden">Done</span>
          <span className="hidden sm:inline">Close Settings</span>
        </button>
      </div>

      {/* Main Body Grid */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
        {/* Sidebar Controls */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/20 dark:border-white/10 glass-sidebar shrink-0 p-3 md:p-4 flex flex-row md:flex-col justify-between overflow-x-auto md:overflow-y-auto gap-3 backdrop-blur-xl">
          <nav className="flex flex-row md:flex-col gap-2 md:gap-1.5 md:space-y-1.5 overflow-x-auto md:overflow-x-visible pb-1.5 md:pb-0 scrollbar-none w-full md:w-auto">
            {[
              { id: "profile", label: "User Profile", icon: UserIcon, desc: "Avatars, emails & passwords" },
              { id: "notifications", label: "Notifications", icon: Bell, desc: "Mutes, sounds & rules" },
              { id: "privacy", label: "Privacy & Security", icon: Shield, desc: "2FA, blocked users & sessions" },
              { id: "appearance", label: "Appearance", icon: Palette, desc: "Themes, sizes & accents" },
              { id: "data", label: "Data & Storage", icon: HardDrive, desc: "Exports, downloads & clearing" }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-auto md:w-full text-left p-2.5 md:p-3 rounded-2xl flex items-center md:items-start gap-2 md:gap-3 transition-all duration-200 border group shrink-0 cursor-pointer btn-spring ${
                    isActive
                      ? "btn-cobalt text-white shadow-md shadow-indigo-500/25 border-indigo-400/40"
                      : "hover:bg-white/50 dark:hover:bg-slate-800/40 border-transparent text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 md:h-5 md:w-5 shrink-0 ${
                      isActive ? "text-white" : "text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                    }`}
                  />
                  <div>
                    <div className="text-xs md:text-[13px] font-bold tracking-tight leading-none md:leading-normal">
                      {tab.label}
                    </div>
                    <div
                      className={`hidden md:block text-[10px] leading-tight ${
                        isActive ? "text-white/80" : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {tab.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="hidden md:block pt-4 border-t border-white/20 dark:border-white/10">
            <div className="flex items-center gap-2 px-2.5 py-2">
              <div className="relative">
                <img
                  src={user?.avatar || getAnimalAvatar(user?.name)}
                  alt="avatar"
                  className="h-9 w-9 rounded-full object-cover border border-white/40 dark:border-white/10 bg-slate-100 shadow-sm"
                />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{user?.name}</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-none">{user?.email}</div>
              </div>
            </div>
            <button
              onClick={() => {
                if (confirm("Are you sure you want to log out?")) logout();
              }}
              className="w-full mt-2 py-2 px-3 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center gap-2 transition border border-transparent hover:border-rose-500/20 cursor-pointer btn-spring"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out Account</span>
            </button>
          </div>
        </div>

        {/* Workspace Panes */}
        <div className="flex-1 overflow-y-auto bg-transparent p-4 md:p-8 custom-scrollbar">
          <div className="max-w-2xl mx-auto space-y-8">
            {activeTab === "profile" && (
              <ProfileTab
                user={user}
                name={name}
                setName={setName}
                avatar={avatar}
                bio={bio}
                setBio={setBio}
                isUpdatingProfile={isUpdatingProfile}
                isUploadingAvatar={isUploadingAvatar}
                handleFileSelected={handleFileSelected}
                handleRemoveAvatar={handleRemoveAvatar}
                handleSaveProfile={handleSaveProfile}
                newEmail={newEmail}
                setNewEmail={setNewEmail}
                isSendingEmailRequest={isSendingEmailRequest}
                emailVerificationSentLink={emailVerificationSentLink}
                handleRequestEmailChange={handleRequestEmailChange}
                showToast={showToast}
                currentPassword={currentPassword}
                setCurrentPassword={setCurrentPassword}
                newPassword={newPassword}
                setNewPassword={setNewPassword}
                confirmNewPassword={confirmNewPassword}
                setConfirmNewPassword={setConfirmNewPassword}
                isChangingPassword={isChangingPassword}
                passError={passError}
                handleChangePassword={handleChangePassword}
                handleDeactivate={handleDeactivate}
                handleDeleteAccount={handleDeleteAccount}
              />
            )}

            {activeTab === "notifications" && (
              <NotificationsTab
                notifPrefs={notifPrefs}
                setNotifPrefs={setNotifPrefs}
                handleToggleNotifPref={handleToggleNotifPref}
                pushPermission={pushPermission}
                handleRequestPushPermission={handleRequestPushPermission}
                getAuthHeader={getAuthHeader}
                showToast={showToast}
              />
            )}

            {activeTab === "privacy" && (
              <PrivacyTab
                user={user}
                privacyPrefs={privacyPrefs}
                handleTogglePrivacyPref={handleTogglePrivacyPref}
                handleChangeLastSeen={handleChangeLastSeen}
                twoFactorActive={twoFactorActive}
                qrCodeUrl={qrCodeUrl}
                twoFactorSecret={twoFactorSecret}
                totpCode={totpCode}
                setTotpCode={setTotpCode}
                backupCodes={backupCodes}
                backupCodesSaved={backupCodesSaved}
                setBackupCodesSaved={setBackupCodesSaved}
                isEnabling2FA={isEnabling2FA}
                handleStartEnable2FA={handleStartEnable2FA}
                handleVerify2FA={handleVerify2FA}
                handleDisable2FA={handleDisable2FA}
                handleUnblockUser={handleUnblockUser}
                sessions={sessions}
                isLoadingSessions={isLoadingSessions}
                handleRevokeSession={handleRevokeSession}
                handleRevokeAllSessions={handleRevokeAllSessions}
                showToast={showToast}
              />
            )}

            {activeTab === "appearance" && (
              <AppearanceTab
                themePref={themePref}
                handleToggleTheme={handleToggleTheme}
                accentColor={accentColor}
                handleSelectAccent={handleSelectAccent}
                fontSize={fontSize}
                handleSelectFontSize={handleSelectFontSize}
              />
            )}

            {activeTab === "data" && (
              <DataTab
                autoDownload={autoDownload}
                setAutoDownload={setAutoDownload}
                getAuthHeader={getAuthHeader}
                showToast={showToast}
                handleClearCache={handleClearCache}
                handleExportHistory={handleExportHistory}
              />
            )}
          </div>
        </div>
      </div>

      <ImageCropperModal
        isOpen={cropperOpen}
        imageSrc={selectedImageSrc}
        onCancel={() => setCropperOpen(false)}
        onConfirm={handleCropperConfirm}
        isProcessing={isUploadingAvatar}
      />
    </div>
  );
}
