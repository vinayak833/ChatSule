import { useEffect, useState } from 'react';
import { useAuthStore } from './store/authStore.js';
import { useChatStore } from './store/chatStore.js';
import { useSocketStore } from './store/socketStore.js';
import { useUIStore, accentPresets } from './store/uiStore.js';
import Sidebar from './components/Sidebar.jsx';
import ChatWindow from './components/ChatWindow.jsx';
import SettingsView from './components/SettingsView.jsx';
import LoginView from './components/LoginView.jsx';
import NotificationToast from './components/NotificationToast.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import CallOverlay from './components/CallOverlay.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import { Loader2 } from 'lucide-react';

export default function App() {
  const { isAuthenticated, isLoading, checkAuth, user } = useAuthStore();
  const { fetchConversations, activeConversationId } = useChatStore();
  const { connectSocket, disconnectSocket, isConnected } = useSocketStore();
  const { 
    isSettingsOpen,
    themePref,
    accentColor,
    fontSize,
    setThemePref,
    setAccentColor,
    setFontSize,
    setNotificationsEnabled,
    setNotificationPreviewEnabled,
    setSoundEnabled
  } = useUIStore();

  const [viewportHeight, setViewportHeight] = useState("100dvh");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const updateHeight = () => {
      if (window.visualViewport) {
        setViewportHeight(`${window.visualViewport.height}px`);
      } else {
        setViewportHeight(`${window.innerHeight}px`);
      }
    };

    updateHeight();

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", updateHeight);
      window.visualViewport.addEventListener("scroll", updateHeight);
    } else {
      window.addEventListener("resize", updateHeight);
    }

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", updateHeight);
        window.visualViewport.removeEventListener("scroll", updateHeight);
      } else {
        window.removeEventListener("resize", updateHeight);
      }
    };
  }, []);

  // 1. Verify user authentication session on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Load preferences from DB when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    const token = localStorage.getItem('chat_token');
    if (!token) return;

    // Fetch appearance
    fetch('/api/settings/appearance', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      if (data.success && data.appearance) {
        if (data.appearance.theme) setThemePref(data.appearance.theme);
        if (data.appearance.accentColor) setAccentColor(data.appearance.accentColor);
        if (data.appearance.fontSize) setFontSize(data.appearance.fontSize);
      }
    })
    .catch(err => console.error('Error fetching appearance:', err));

    // Fetch notifications
    fetch('/api/settings/notifications', {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(data => {
      if (data.success && data.notifications) {
        const n = data.notifications;
        if (n.notificationsEnabled !== undefined) setNotificationsEnabled(n.notificationsEnabled);
        if (n.notificationPreviewEnabled !== undefined) setNotificationPreviewEnabled(n.notificationPreviewEnabled);
        if (n.soundEnabled !== undefined) setSoundEnabled(n.soundEnabled);
      }
    })
    .catch(err => console.error('Error fetching notification prefs:', err));
  }, [isAuthenticated, setThemePref, setAccentColor, setFontSize, setNotificationsEnabled, setNotificationPreviewEnabled, setSoundEnabled]);

  // Apply visual preferences to DOM
  useEffect(() => {
    // 1. Theme
    if (themePref === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (themePref === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (isSystemDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    // 2. Accent
    const colors = accentPresets[accentColor] || accentPresets.indigo;
    const root = document.documentElement;
    root.style.setProperty('--accent-light', colors.light);
    root.style.setProperty('--accent-light-100', colors.light100);
    root.style.setProperty('--accent-main-500', colors.main500);
    root.style.setProperty('--accent-main', colors.main);
    root.style.setProperty('--accent-hover', colors.hover);
    root.style.setProperty('--accent-active', colors.active);
    root.style.setProperty('--accent-dark', colors.dark);

    // 3. Font size
    if (fontSize === 'small') {
      document.documentElement.style.fontSize = '14px';
    } else if (fontSize === 'large') {
      document.documentElement.style.fontSize = '18px';
    } else {
      document.documentElement.style.fontSize = '16px';
    }
  }, [themePref, accentColor, fontSize]);

  // 3. Connect socket and sync data when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      connectSocket();
      fetchConversations();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated, connectSocket, disconnectSocket, fetchConversations]);

  // Render a clean modern booting page during session checks
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center text-slate-600 dark:text-slate-400 gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-xs font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500">Establishing Encrypted Tunnel...</p>
      </div>
    );
  }

  // Auth Guard
  if (!isAuthenticated) {
    return (
      <ErrorBoundary>
        <LoginView />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div 
        style={{ height: viewportHeight }}
        className="w-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col overflow-hidden relative antialiased transition-colors duration-150"
      >
        {/* Main Multi-Pane Layout */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          <div className={`h-full shrink-0 ${activeConversationId || isSettingsOpen ? 'hidden md:block' : 'block w-full md:w-auto'}`}>
            <Sidebar />
          </div>
          <div className={`flex-1 min-w-0 h-full ${!activeConversationId && !isSettingsOpen ? 'hidden md:flex' : 'flex'}`}>
            {isSettingsOpen ? <SettingsView /> : <ChatWindow />}
          </div>
        </div>

        {/* Floating In-App Notifications toasts */}
        <NotificationToast />

        {/* Command Palette search overlay */}
        <CommandPalette />

        {/* Global Real-Time Call overlay */}
        <CallOverlay />
      </div>
    </ErrorBoundary>
  );
}
