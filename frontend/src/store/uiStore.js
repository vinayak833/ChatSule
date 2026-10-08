import { create } from 'zustand';

export const accentPresets = {
  indigo: {
    light: 'rgb(240, 244, 255)',
    light100: 'rgb(224, 231, 255)',
    main500: 'rgb(99, 102, 241)',
    main: 'rgb(79, 70, 229)',
    hover: 'rgb(67, 56, 202)',
    active: 'rgb(55, 48, 163)',
    dark: 'rgb(26, 26, 80)',
  },
  emerald: {
    light: 'rgb(236, 253, 245)',
    light100: 'rgb(209, 250, 229)',
    main500: 'rgb(16, 185, 129)',
    main: 'rgb(5, 150, 105)',
    hover: 'rgb(4, 120, 87)',
    active: 'rgb(6, 95, 70)',
    dark: 'rgb(6, 40, 30)',
  },
  rose: {
    light: 'rgb(255, 241, 242)',
    light100: 'rgb(254, 226, 226)',
    main500: 'rgb(244, 63, 94)',
    main: 'rgb(225, 29, 72)',
    hover: 'rgb(190, 24, 74)',
    active: 'rgb(159, 18, 57)',
    dark: 'rgb(70, 10, 30)',
  },
  amber: {
    light: 'rgb(254, 243, 199)',
    light100: 'rgb(253, 230, 138)',
    main500: 'rgb(245, 158, 11)',
    main: 'rgb(217, 119, 6)',
    hover: 'rgb(180, 83, 9)',
    active: 'rgb(146, 64, 14)',
    dark: 'rgb(60, 30, 5)',
  },
  violet: {
    light: 'rgb(245, 243, 255)',
    light100: 'rgb(237, 233, 254)',
    main500: 'rgb(139, 92, 246)',
    main: 'rgb(124, 58, 237)',
    hover: 'rgb(109, 40, 217)',
    active: 'rgb(91, 33, 182)',
    dark: 'rgb(40, 15, 80)',
  }
};

export const useUIStore = create((set, get) => ({
  isDarkMode: localStorage.getItem('theme') === 'dark',
  themePref: localStorage.getItem('theme_pref') || 'system',
  accentColor: localStorage.getItem('accent_color') || 'indigo',
  fontSize: localStorage.getItem('font_size') || 'medium',
  notificationsEnabled: localStorage.getItem('notifications_enabled') !== 'false',
  notificationPreviewEnabled: localStorage.getItem('notification_preview_enabled') !== 'false',
  soundEnabled: localStorage.getItem('sound_enabled') !== 'false',

  toggleDarkMode: () => {
    set((state) => {
      const nextDark = !state.isDarkMode;
      const themeVal = nextDark ? 'dark' : 'light';
      localStorage.setItem('theme', themeVal);
      localStorage.setItem('theme_pref', themeVal);
      if (nextDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      // Sync with backend if logged in
      const token = localStorage.getItem('chat_token');
      if (token) {
        fetch('/api/settings/appearance', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ theme: themeVal })
        }).catch(err => console.error('Error syncing theme to backend:', err));
      }

      return { isDarkMode: nextDark, themePref: themeVal };
    });
  },

  setThemePref: (theme) => {
    localStorage.setItem('theme_pref', theme);
    localStorage.setItem('theme', theme);
    set({ themePref: theme });
    
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      set({ isDarkMode: true });
    } else if (theme === "light") {
      document.documentElement.classList.remove("dark");
      set({ isDarkMode: false });
    } else {
      const isSystemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (isSystemDark) {
        document.documentElement.classList.add("dark");
        set({ isDarkMode: true });
      } else {
        document.documentElement.classList.remove("dark");
        set({ isDarkMode: false });
      }
    }
  },

  setAccentColor: (color) => {
    localStorage.setItem('accent_color', color);
    set({ accentColor: color });
    
    const colors = accentPresets[color] || accentPresets.indigo;
    const root = document.documentElement;
    root.style.setProperty('--accent-light', colors.light);
    root.style.setProperty('--accent-light-100', colors.light100);
    root.style.setProperty('--accent-main-500', colors.main500);
    root.style.setProperty('--accent-main', colors.main);
    root.style.setProperty('--accent-hover', colors.hover);
    root.style.setProperty('--accent-active', colors.active);
    root.style.setProperty('--accent-dark', colors.dark);
  },

  setFontSize: (size) => {
    localStorage.setItem('font_size', size);
    set({ fontSize: size });
    
    if (size === 'small') {
      document.documentElement.style.fontSize = '14px';
    } else if (size === 'large') {
      document.documentElement.style.fontSize = '18px';
    } else {
      document.documentElement.style.fontSize = '16px';
    }
  },

  setNotificationsEnabled: (enabled) => {
    localStorage.setItem('notifications_enabled', String(enabled));
    set({ notificationsEnabled: enabled });
  },

  setNotificationPreviewEnabled: (enabled) => {
    localStorage.setItem('notification_preview_enabled', String(enabled));
    set({ notificationPreviewEnabled: enabled });
  },

  setSoundEnabled: (enabled) => {
    localStorage.setItem('sound_enabled', String(enabled));
    set({ soundEnabled: enabled });
  },

  mutedConversationIds: JSON.parse(localStorage.getItem('muted_conversations') || '[]'),
  toggleMuteConversation: (id) => {
    set((state) => {
      const current = [...state.mutedConversationIds];
      const index = current.indexOf(id);
      if (index > -1) {
        current.splice(index, 1);
      } else {
        current.push(id);
      }
      localStorage.setItem('muted_conversations', JSON.stringify(current));
      return { mutedConversationIds: current };
    });
  },

  pinnedConversationIds: JSON.parse(localStorage.getItem('pinned_conversations') || '[]'),
  togglePinConversation: (id) => {
    set((state) => {
      const current = [...state.pinnedConversationIds];
      const index = current.indexOf(id);
      if (index > -1) {
        current.splice(index, 1);
      } else {
        current.push(id);
      }
      localStorage.setItem('pinned_conversations', JSON.stringify(current));
      return { pinnedConversationIds: current };
    });
  },

  isCommandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ isCommandPaletteOpen: open }),

  isSettingsOpen: false,
  setSettingsOpen: (open) => set({ isSettingsOpen: open })
}));
