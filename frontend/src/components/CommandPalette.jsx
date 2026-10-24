import React, { useState, useEffect, useRef } from 'react';
import { useUIStore } from '../store/uiStore.js';
import { useChatStore } from '../store/chatStore.js';
import { useAuthStore } from '../store/authStore.js';
import { Search, MessageSquare, Users, Command, CornerDownLeft, X } from 'lucide-react';

export default function CommandPalette() {
  const { isCommandPaletteOpen, setCommandPaletteOpen } = useUIStore();
  const { conversations, selectConversation, createDirectConversation } = useChatStore();
  const { user } = useAuthStore();

  const [query, setQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  // Fetch all users to allow jumping to users that we don't have active chat with
  useEffect(() => {
    if (isCommandPaletteOpen) {
      const loadUsers = async () => {
        try {
          const headers = useAuthStore.getState().getAuthHeader();
          const res = await fetch('/api/users', { headers });
          const data = await res.json();
          if (res.ok && data.success) {
            setAllUsers(data.users);
          }
        } catch (err) {
          console.error('Failed to load users for command palette:', err);
        }
      };
      loadUsers();
      setQuery('');
      setSelectedIndex(0);
      // Focus input
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  // Global keydown listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
      } else if (e.key === 'Escape' && isCommandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  // Filter items
  const normalizedQuery = query.toLowerCase().trim();

  // 1. Matching Conversations
  const matchedConversations = conversations.map(c => {
    let title = c.groupName || 'Group Chat';
    if (c.type === 'direct') {
      const other = c.participants.find((p) => p.id !== user?.id);
      if (other) title = other.name;
    }
    return { ...c, displayName: title };
  }).filter(c => c.displayName.toLowerCase().includes(normalizedQuery));

  // 2. Matching Users (who are not already in conversations)
  const conversationUserIds = new Set(
    conversations
      .filter(c => c.type === 'direct')
      .map(c => {
        const other = c.participants.find((p) => p.id !== user?.id);
        return other?.id;
      })
      .filter(Boolean)
  );

  const matchedUsers = allUsers.filter(u => 
    !conversationUserIds.has(u.id) && 
    (u.name.toLowerCase().includes(normalizedQuery) || u.email.toLowerCase().includes(normalizedQuery))
  );

  // Flattened items for keyboard navigation
  const flatItems = [
    ...matchedConversations.map(c => ({
      type: 'conversation',
      id: c.id,
      name: c.displayName
    })),
    ...matchedUsers.map(u => ({
      type: 'user',
      id: u.id,
      name: u.name,
      email: u.email,
      userObj: u
    }))
  ];

  const handleSelect = async (item) => {
    if (item.type === 'conversation') {
      selectConversation(item.id);
    } else {
      const convId = await createDirectConversation(item.id);
      if (convId) selectConversation(convId);
    }
    setCommandPaletteOpen(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, flatItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + flatItems.length) % Math.max(1, flatItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flatItems[selectedIndex]) {
        handleSelect(flatItems[selectedIndex]);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xl z-50 flex items-start justify-center pt-[15vh] p-4 select-none animate-in fade-in duration-150">
      <div className="glass-surface border border-white/40 dark:border-white/10 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col overflow-hidden max-h-[50vh] backdrop-blur-2xl">
        {/* Search header */}
        <div className="p-4 border-b border-white/20 dark:border-white/10 flex items-center gap-3">
          <Search className="h-5 w-5 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type name, email, or group to jump to..."
            className="flex-1 bg-transparent text-sm text-slate-800 dark:text-white outline-none placeholder-slate-400 dark:placeholder-slate-400 font-medium"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg border border-white/30 dark:border-white/10 glass-surface text-[10px] font-bold text-slate-500 dark:text-slate-400 shrink-0 shadow-xs">
            ESC
          </kbd>
          <button
            onClick={() => setCommandPaletteOpen(false)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-white/40 dark:hover:bg-slate-800/40 transition btn-spring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2.5 divide-y divide-transparent min-h-0 custom-scrollbar">
          {flatItems.length === 0 ? (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
              No direct chats or team contacts found matching "{query}"
            </div>
          ) : (
            <div className="space-y-1">
              {flatItems.map((item, idx) => {
                const isActive = idx === selectedIndex;
                return (
                  <button
                    key={`${item.type}-${item.id}`}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left p-3 rounded-2xl flex items-center justify-between gap-3 transition cursor-pointer spring-tactile ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/15 via-indigo-600/20 to-indigo-600/10 dark:from-blue-600/25 dark:to-indigo-600/15 text-indigo-950 dark:text-white border border-indigo-500/30 shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-800/40 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`p-2 rounded-xl shrink-0 ${
                        isActive ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-sm shadow-indigo-500/30' : 'glass-surface border border-white/20 text-slate-500'
                      }`}>
                        {item.type === 'conversation' ? (
                           <MessageSquare className="h-4 w-4" />
                        ) : (
                          <Users className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{item.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {item.type === 'conversation' ? 'Active Conversation' : item.email}
                        </p>
                      </div>
                    </div>

                    {isActive && (
                      <span className="text-[10px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-bold shrink-0">
                        Jump to
                        <CornerDownLeft className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="px-4 py-2.5 glass-surface border-t border-white/20 dark:border-white/10 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 shrink-0 font-sans">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded-md border border-white/30 dark:border-white/10 glass-surface font-bold text-[9px]">↑↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded-md border border-white/30 dark:border-white/10 glass-surface font-bold text-[9px]">Enter</kbd> Open
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Command className="h-3 w-3" />
            <span>Cmd+K / Ctrl+K to toggle</span>
          </div>
        </div>
      </div>
    </div>
  );
}
