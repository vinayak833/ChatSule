import { useState, useEffect } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useUIStore } from "../store/uiStore.js";
import { motion, AnimatePresence } from "motion/react";
import ImageCropperModal from "./ImageCropperModal.jsx";
import {
  ArrowLeft,
  User as UserIcon,
  Bell,
  Shield,
  Palette,
  HardDrive,
  ShieldAlert,
  KeyRound,
  Mail,
  Lock,
  LogOut,
  Check,
  RefreshCw,
  VolumeX,
  Laptop,
  UserMinus,
  Download,
  Trash2,
  Smartphone,
  AlertTriangle,
  Upload
} from "lucide-react";
export default function SettingsView() {
  const { user, token, updateUserInStore, logout, getAuthHeader } = useAuthStore();
  const { setSettingsOpen, isDarkMode, toggleDarkMode } = useUIStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [toast, setToast] = useState(null);
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4e3);
  };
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
  const [notifPrefs, setNotifPrefs] = useState({
    notificationsEnabled: true,
    notificationPreviewEnabled: true,
    soundEnabled: true,
    mutedConversations: []
  });
  const [pushPermission, setPushPermission] = useState("default");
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
  const [themePref, setThemePref] = useState("system");
  const [accentColor, setAccentColor] = useState("indigo");
  const [fontSize, setFontSize] = useState("medium");
  const [autoDownload, setAutoDownload] = useState(true);
  useEffect(() => {
    if (!token) return;
    fetch("/api/settings/notifications", { headers: getAuthHeader() }).then((res) => res.json()).then((data) => {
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
    fetch("/api/settings/privacy", { headers: getAuthHeader() }).then((res) => res.json()).then((data) => {
      if (data.success) {
        setPrivacyPrefs({
          readReceiptsEnabled: data.readReceiptsEnabled,
          lastSeenVisibility: data.lastSeenVisibility,
          blockedUsers: data.blockedUsers
        });
      }
    });
    fetch("/api/settings/appearance", { headers: getAuthHeader() }).then((res) => res.json()).then((data) => {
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
    fetch("/api/settings/data", { headers: getAuthHeader() }).then((res) => res.json()).then((data) => {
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
    fetch("/api/settings/sessions", { headers: getAuthHeader() }).then((res) => res.json()).then((data) => {
      if (data.success) setSessions(data.sessions);
      setIsLoadingSessions(false);
    }).catch(() => setIsLoadingSessions(false));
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
      // Reset input value so same file can be selected again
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
        headers: {
          ...getAuthHeader()
        },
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
    
    // Sync to global UI store in real time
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
    link.setAttribute("download", `chat-history-export.json`);
    fetch("/api/settings/export", { headers: getAuthHeader() }).then((res) => {
      if (!res.ok) throw new Error("Failed to export history.");
      return res.blob();
    }).then((blob) => {
      const url = window.URL.createObjectURL(blob);
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Export downloaded successfully!");
    }).catch((err) => showToast(err.message, "error"));
  };
  const handleClearCache = () => {
    if (!confirm("Are you sure you want to clear your local storage and cached media? This will reset local client-only configurations.")) return;
    localStorage.clear();
    showToast("Local cache cleared successfully!");
    setTimeout(() => {
      window.location.reload();
    }, 1e3);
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
  return <div className="h-full w-full bg-slate-50 dark:bg-slate-950 flex flex-col min-h-0 text-slate-800 dark:text-slate-200 antialiased font-sans">
      
      {
    /* Toast Notification */
  }
      <AnimatePresence>
        {toast && <motion.div
    initial={{ opacity: 0, y: -20, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -20, scale: 0.95 }}
    className={`fixed top-12 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 border font-medium text-sm text-white ${toast.type === "success" ? "bg-emerald-600 border-emerald-500" : "bg-rose-600 border-rose-500"}`}
  >
            <Check className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </motion.div>}
      </AnimatePresence>

      {
    /* Header Panel */
  }
      <div className="h-16 border-b border-slate-200 dark:border-slate-800/60 bg-white dark:bg-slate-900 shrink-0 px-6 flex items-center justify-between shadow-sm select-none">
        <div className="flex items-center gap-3">
          <button
    onClick={() => setSettingsOpen(false)}
    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 transition-colors"
    title="Go Back to Chat"
  >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50 tracking-tight">System Settings</h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">Configure profile preferences, security parameters & themes</p>
          </div>
        </div>
        <button
    onClick={() => setSettingsOpen(false)}
    className="text-xs font-semibold px-4 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-950/60 transition-colors"
  >
          Close Settings
        </button>
      </div>

      {
    /* Main Body Grid */
  }
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
        
        {
    /* Sidebar Controls */
  }
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800/50 bg-white dark:bg-slate-900 shrink-0 p-3 md:p-4 flex flex-row md:flex-col justify-between overflow-x-auto md:overflow-y-auto gap-3">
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
    return <button
      key={tab.id}
      onClick={() => setActiveTab(tab.id)}
      className={`w-auto md:w-full text-left p-2.5 md:p-3 rounded-xl flex items-center md:items-start gap-2 md:gap-3 transition-all duration-150 border group shrink-0 ${isActive ? "bg-indigo-600 border-indigo-500 text-white shadow-md" : "hover:bg-slate-50 dark:hover:bg-slate-800/50 border-transparent text-slate-600 dark:text-slate-300"}`}
    >
                  <Icon className={`h-4.5 w-4.5 md:h-5 md:w-5 shrink-0 ${isActive ? "text-white" : "text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-200"}`} />
                  <div>
                    <div className="text-xs md:text-[13px] font-semibold tracking-tight leading-none md:leading-normal">{tab.label}</div>
                    <div className={`hidden md:block text-[10px] leading-tight ${isActive ? "text-indigo-100" : "text-slate-400 dark:text-slate-500"}`}>{tab.desc}</div>
                  </div>
                </button>;
  })}
          </nav>

          <div className="hidden md:block pt-4 border-t border-slate-100 dark:border-slate-800/50">
            <div className="flex items-center gap-2 px-2.5 py-2">
              <div className="relative">
                <img
    src={user?.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(user?.name || "")}`}
    alt="avatar"
    className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100"
  />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{user?.name}</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-none">{user?.email}</div>
              </div>
            </div>
            <button
    onClick={() => {
      if (confirm("Are you sure you want to log out?")) logout();
    }}
    className="w-full mt-2 py-2 px-3 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-transparent hover:border-rose-100 dark:hover:border-rose-950/40"
  >
              <LogOut className="h-4 w-4" />
              <span>Sign Out Account</span>
            </button>
          </div>
        </div>

        {
    /* Workspace Panes */
  }
        <div className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 md:p-8">
          <div className="max-w-2xl mx-auto space-y-8">
            
            {
    /* PROFILE TABS */
  }
            {activeTab === "profile" && <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Your Profile</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Modify your presence details, email address & password hash</p>
                </div>

                {
    /* Form 1: Identity */
  }
                <form onSubmit={handleSaveProfile} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-5">
                  <div className="flex items-center gap-5 pb-4 border-b border-slate-100 dark:border-slate-800/40">
                    <img
                      src={avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name || "default")}`}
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

                {
    /* Form 2: Email Change */
  }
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

                  {
    /* Dev confirmation helper */
  }
                  {emailVerificationSentLink && <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40 text-amber-800 dark:text-amber-400 space-y-1.5 text-xs">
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
                    </div>}
                </form>

                {
    /* Form 3: Password Changes */
  }
                <form onSubmit={handleChangePassword} className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <Lock className="h-5 w-5 text-indigo-500 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Change Password</h3>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Must meet complexity validation rules; signs out other active tabs</p>
                    </div>
                  </div>

                  {passError && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-medium">
                      {passError}
                    </div>}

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

                {
    /* Form 4: Deactivation */
  }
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
    className="flex-1 py-2 bg-rose-50 dark:bg-rose-950/20 border border-rose-200/50 dark:border-rose-900/40 hover:bg-rose-100 text-rose-700 dark:text-rose-400 text-xs font-bold rounded-lg transition-colors"
  >
                      Deactivate Account (Recoverable)
                    </button>
                    <button
    type="button"
    onClick={handleDeleteAccount}
    className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors shadow"
  >
                      Permanently Delete Account
                    </button>
                  </div>
                </div>
              </div>}

            {
    /* NOTIFICATIONS TABS */
  }
            {activeTab === "notifications" && <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Notification Settings</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Configure desktop alerts, sound controls, and muted conversation states</p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-5">
                  <div className="space-y-4">
                    
                    {
    /* Toggle 1: Global Toggle */
  }
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/40">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Global In-App Notifications</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">Toggles all browser/desktop alert overlays inside the app</div>
                      </div>
                      <button
    onClick={() => handleToggleNotifPref("notificationsEnabled", !notifPrefs.notificationsEnabled)}
    className={`w-11 h-6 rounded-full transition-colors relative flex items-center ${notifPrefs.notificationsEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
  >
                        <span className={`h-4.5 w-4.5 rounded-full bg-white absolute transition-all ${notifPrefs.notificationsEnabled ? "right-1" : "left-1"}`} />
                      </button>
                    </div>

                    {
    /* Toggle 2: Sounds */
  }
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/40">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Alert Sound on Messages</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">Play a discrete chime sound whenever a new message is received</div>
                      </div>
                      <button
    onClick={() => handleToggleNotifPref("soundEnabled", !notifPrefs.soundEnabled)}
    className={`w-11 h-6 rounded-full transition-colors relative flex items-center ${notifPrefs.soundEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
  >
                        <span className={`h-4.5 w-4.5 rounded-full bg-white absolute transition-all ${notifPrefs.soundEnabled ? "right-1" : "left-1"}`} />
                      </button>
                    </div>

                    {
    /* Toggle 3: Notification Preview */
  }
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/40">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Show Message Preview Content</div>
                        <div className="text-[10px] text-slate-400 dark:text-slate-500">Disable this to hide message details (displays generic "New Message")</div>
                      </div>
                      <button
    onClick={() => handleToggleNotifPref("notificationPreviewEnabled", !notifPrefs.notificationPreviewEnabled)}
    className={`w-11 h-6 rounded-full transition-colors relative flex items-center ${notifPrefs.notificationPreviewEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
  >
                        <span className={`h-4.5 w-4.5 rounded-full bg-white absolute transition-all ${notifPrefs.notificationPreviewEnabled ? "right-1" : "left-1"}`} />
                      </button>
                    </div>

                    {
    /* Desktop Push Permissions */
  }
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
    className="text-xs font-semibold px-4.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700/80 transition-colors"
  >
                        Request Desktop Authorization
                      </button>
                    </div>

                  </div>
                </div>

                {
    /* Per-Conversation Mutes */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <VolumeX className="h-5 w-5 text-indigo-500 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Muted Conversations List</h3>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">These rooms will bypass sounds & badge counts until unmuted</p>
                    </div>
                  </div>

                  {notifPrefs.mutedConversations.length === 0 ? <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-800/50 select-none">
                      No active conversations currently muted
                    </div> : <div className="space-y-2 max-h-48 overflow-y-auto">
                      {notifPrefs.mutedConversations.map((m, idx) => <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800">
                          <div className="text-xs overflow-hidden truncate flex-1 pr-4">
                            <span className="font-bold text-slate-800 dark:text-slate-200">Conversation #{m.conversation.slice(-6)}</span>
                            <span className="block text-[10px] text-slate-400">Muted Until: {new Date(m.mutedUntil).toLocaleString()}</span>
                          </div>
                          <button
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
    className="text-[10px] font-bold px-2 py-1 rounded bg-slate-100 hover:bg-rose-50 hover:text-rose-600 dark:bg-slate-800 dark:hover:bg-rose-950/20 text-slate-600 dark:text-slate-300 transition-colors"
  >
                            Unmute
                          </button>
                        </div>)}
                    </div>}
                </div>

              </div>}

            {
    /* PRIVACY & SECURITY TABS */
  }
            {activeTab === "privacy" && <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Privacy & Security</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Protect account boundaries with 2FA, session list auditing & bidirection block constraints</p>
                </div>

                {
    /* Block 1: Read receipts and seen status */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/40">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Global Read Receipts</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500">When off, your own seen ticks will never be broadcast over sockets</div>
                    </div>
                    <button
    onClick={() => handleTogglePrivacyPref("readReceiptsEnabled", !privacyPrefs.readReceiptsEnabled)}
    className={`w-11 h-6 rounded-full transition-colors relative flex items-center ${privacyPrefs.readReceiptsEnabled ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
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
    className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-slate-100"
  >
                      <option value="everyone">Everyone</option>
                      <option value="contacts">Contacts Only</option>
                      <option value="nobody">Nobody</option>
                    </select>
                  </div>
                </div>

                {
    /* Block 2: Two-Factor (TOTP) Setup */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-indigo-500 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Two-Factor Authentication (TOTP)</h3>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Increase account safety by requiring a temporary authenticator token on sign-ins</p>
                    </div>
                  </div>

                  {twoFactorActive ? <div className="space-y-4 pt-1">
                      <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-3">
                        <Check className="h-5 w-5 text-emerald-600" />
                        <div>
                          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-400">Two-Factor Authentication is Active</div>
                          <p className="text-[10px] text-emerald-600/80 dark:text-emerald-500 leading-none">Your identity is shielded. Backup codes can restore lost keys.</p>
                        </div>
                      </div>

                      {backupCodes.length > 0 && <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between">
                            <span>🔑 Your 8-Digit Backup Codes (Store Safely!)</span>
                            <button
    type="button"
    onClick={() => {
      navigator.clipboard.writeText(backupCodes.join("\n"));
      showToast("Copied backup codes to clipboard");
    }}
    className="text-[10px] bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 px-2 py-1 rounded text-slate-700 dark:text-slate-200 font-semibold"
  >
                              Copy All
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2 font-mono text-xs text-center">
                            {backupCodes.map((code, idx) => <div key={idx} className="p-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-slate-800 dark:text-slate-200 select-all font-bold">
                                {code}
                              </div>)}
                          </div>
                          <label className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 select-none pt-1">
                            <input
    type="checkbox"
    checked={backupCodesSaved}
    onChange={(e) => setBackupCodesSaved(e.target.checked)}
    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
  />
                            <span>I have safely written down or copied these codes.</span>
                          </label>
                        </div>}

                      <button
    type="button"
    onClick={handleDisable2FA}
    className="w-full py-2 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 text-xs font-bold rounded-lg border border-rose-100 dark:border-rose-950/40 hover:bg-rose-100 transition-colors"
  >
                        Deactivate Two-Factor Protection
                      </button>
                    </div> : <div className="pt-2">
                      {!qrCodeUrl ? <button
    type="button"
    onClick={handleStartEnable2FA}
    disabled={isEnabling2FA}
    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all shadow-sm"
  >
                          {isEnabling2FA ? "Contacting Authenticator Service..." : "Configure Two-Factor Authenticator"}
                        </button> : <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-800/50 space-y-4">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">Scan this QR code with Google Authenticator or Microsoft Authenticator, then submit the 6-digit verification code below:</p>
                          
                          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 p-4 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                            <img src={qrCodeUrl} alt="2FA QR Code" className="h-36 w-36 select-none bg-white p-1 rounded border" />
                            <div className="space-y-1.5 text-xs text-center sm:text-left">
                              <div className="font-bold text-slate-800 dark:text-slate-200">Manual Setup Key</div>
                              <code className="block font-mono text-[11px] bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 rounded select-all font-bold tracking-wider">{twoFactorSecret}</code>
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
    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
  >
                              Verify Token
                            </button>
                          </form>
                        </div>}
                    </div>}
                </div>

                {
    /* Block 3: Blocked Users List */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <UserMinus className="h-5 w-5 text-indigo-500 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Blocked Users Registry</h3>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Blocked users cannot exchange messages with you bidirectionally</p>
                    </div>
                  </div>

                  {privacyPrefs.blockedUsers.length === 0 ? <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50/50 dark:bg-slate-950/20 rounded-xl border border-dashed border-slate-200 dark:border-slate-800/50 select-none">
                      No users in your block list
                    </div> : <div className="space-y-2">
                      {privacyPrefs.blockedUsers.map((blocked) => <div key={blocked.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2.5 overflow-hidden pr-4">
                            <img src={blocked.avatar} alt="blocked avatar" className="h-7 w-7 rounded-full bg-slate-100" />
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{blocked.name}</span>
                          </div>
                          <button
    onClick={() => handleUnblockUser(blocked.id)}
    className="text-[10px] font-bold px-2.5 py-1 rounded bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 transition-colors"
  >
                            Unblock
                          </button>
                        </div>)}
                    </div>}
                </div>

                {
    /* Block 4: Active Session Auditing */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Laptop className="h-5 w-5 text-indigo-500 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Active Device Sessions</h3>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Manage and audit all browser tabs & hardware endpoints signed in</p>
                      </div>
                    </div>
                    {sessions.length > 1 && <button
    onClick={handleRevokeAllSessions}
    className="text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline"
  >
                        Sign Out All Others
                      </button>}
                  </div>

                  {isLoadingSessions ? <div className="p-8 text-center text-xs text-slate-400"><RefreshCw className="h-4 w-4 animate-spin mx-auto mb-2 text-indigo-500" />Fetching sessions list...</div> : <div className="space-y-2.5">
                      {sessions.map((s) => <div key={s.id} className={`p-3 rounded-xl border flex items-start justify-between gap-4 ${s.isCurrent ? "bg-indigo-50/40 dark:bg-indigo-950/10 border-indigo-100 dark:border-indigo-900" : "bg-slate-50 dark:bg-slate-800/20 border-slate-100 dark:border-slate-800"}`}>
                          <div className="flex gap-2.5">
                            <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-150 dark:border-slate-700/80 mt-0.5">
                              {s.deviceInfo.toLowerCase().includes("mobi") ? <Smartphone className="h-4 w-4 text-slate-500" /> : <Laptop className="h-4 w-4 text-slate-500" />}
                            </div>
                            <div className="text-xs overflow-hidden">
                              <div className="font-bold text-slate-800 dark:text-slate-200 truncate flex items-center gap-1.5">
                                <span className="truncate">{s.deviceInfo}</span>
                                {s.isCurrent && <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 text-[8px] font-extrabold uppercase tracking-wide">Current</span>}
                              </div>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight font-mono">
                                IP: {s.ipAddress} • Last Active: {new Date(s.lastActiveAt).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          {!s.isCurrent && <button
    onClick={() => handleRevokeSession(s.id)}
    className="p-1 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:bg-rose-950/20 transition-all shrink-0"
    title="Sign Out Session"
  >
                              <Trash2 className="h-4 w-4" />
                            </button>}
                        </div>)}
                    </div>}
                </div>

              </div>}

            {
    /* APPEARANCE TABS */
  }
            {activeTab === "appearance" && <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Appearance Preferences</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Personalize visual palettes, spacing and layout font sizing</p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-6">
                  
                  {
    /* Theme Mode Selector */
  }
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Application UI Theme</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
    { id: "light", label: "Light Theme" },
    { id: "dark", label: "Dark Theme" },
    { id: "system", label: "System Theme" }
  ].map((theme) => <button
    key={theme.id}
    type="button"
    onClick={() => handleToggleTheme(theme.id)}
    className={`py-2 px-3 text-xs font-bold border rounded-lg transition-colors ${themePref === theme.id ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"}`}
  >
                          {theme.label}
                        </button>)}
                    </div>
                  </div>

                  {
    /* Accent Color Preset Selectors */
  }
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Accent Theme Color</label>
                    <div className="flex gap-3">
                      {[
    { id: "indigo", bg: "bg-indigo-600" },
    { id: "emerald", bg: "bg-emerald-500" },
    { id: "rose", bg: "bg-rose-500" },
    { id: "amber", bg: "bg-amber-500" },
    { id: "violet", bg: "bg-violet-600" }
  ].map((color) => <button
    key={color.id}
    type="button"
    onClick={() => handleSelectAccent(color.id)}
    className={`h-7 w-7 rounded-full flex items-center justify-center transition-transform ${color.bg} ${accentColor === color.id ? "scale-110 ring-4 ring-indigo-500/30" : "hover:scale-105"}`}
  >
                          {accentColor === color.id && <Check className="h-4 w-4 text-white" />}
                        </button>)}
                    </div>
                  </div>

                  {
    /* Font Size Selectors */
  }
                  <div className="space-y-2 pt-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Text Display Font Size</label>
                    <div className="flex gap-2">
                      {[
    { id: "small", label: "Small" },
    { id: "medium", label: "Medium" },
    { id: "large", label: "Large" }
  ].map((size) => <button
    key={size.id}
    type="button"
    onClick={() => handleSelectFontSize(size.id)}
    className={`px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${fontSize === size.id ? "bg-indigo-600 border-indigo-500 text-white" : "bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-850 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}`}
  >
                          {size.label}
                        </button>)}
                    </div>
                  </div>

                </div>
              </div>}

            {
    /* DATA & STORAGE TABS */
  }
            {activeTab === "data" && <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">Data & Storage Settings</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Audit in-app caching controls, media downloads, and export options</p>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-5">
                  
                  {
    /* Media Auto Download */
  }
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/40">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Auto-Download Media Attachments</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">When disabled, click or tap incoming images/files to load them on demand</div>
                    </div>
                    <button
    onClick={() => {
      const next = !autoDownload;
      setAutoDownload(next);
      fetch("/api/settings/data", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAuthHeader() },
        body: JSON.stringify({ autoDownloadMedia: next })
      });
      showToast(`Auto download ${next ? "enabled" : "disabled"}`);
    }}
    className={`w-11 h-6 rounded-full transition-colors relative flex items-center ${autoDownload ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"}`}
  >
                      <span className={`h-4.5 w-4.5 rounded-full bg-white absolute transition-all ${autoDownload ? "right-1" : "left-1"}`} />
                    </button>
                  </div>

                  {
    /* Clean Local Cache */
  }
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                    <div className="pr-2">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-50">Clear Client-Side Storage & Cache</div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Purge all offline storage, image placeholders & reset temporary sessions</div>
                    </div>
                    <button
    type="button"
    onClick={handleClearCache}
    className="text-xs font-bold px-4.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
  >
                      Empty Cache
                    </button>
                  </div>

                </div>

                {
    /* Export Data Panel */
  }
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800/40 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <Download className="h-5 w-5 text-indigo-500 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">Download Chat History (JSON Export)</h3>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight">Compile and download a comprehensive JSON bundle of all your messages, room participants, and attachments</p>
                    </div>
                  </div>

                  <button
    type="button"
    onClick={handleExportHistory}
    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors shadow flex items-center justify-center gap-2"
  >
                    <Download className="h-4 w-4" />
                    <span>Download Chat History Package</span>
                  </button>
                </div>

              </div>}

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
    </div>;
}
