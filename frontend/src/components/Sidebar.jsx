import { useState, useEffect } from "react";
import { useAuthStore } from "../store/authStore.js";
import { useChatStore } from "../store/chatStore.js";
import { useSocketStore } from "../store/socketStore.js";
import { useUIStore } from "../store/uiStore.js";
import { getAnimalAvatar } from "../utils/avatar.js";
import {
  Search,
  MessageSquare,
  Users,
  LogOut,
  Plus,
  X,
  Check,
  Loader2,
  UserPlus,
  UserMinus,
  Mail,
  Sun,
  Moon,
  Pin,
  VolumeX,
  Keyboard,
  Settings,
  Send,
  RefreshCw
} from "lucide-react";
export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const {
    conversations,
    activeConversationId,
    selectConversation,
    onlineUsers,
    createDirectConversation,
    createGroupConversation,
    fetchConversations,
    typingUsers
  } = useChatStore();
  const { emitTypingStop } = useSocketStore();
  const {
    isDarkMode,
    toggleDarkMode,
    mutedConversationIds,
    toggleMuteConversation,
    pinnedConversationIds,
    togglePinConversation,
    setCommandPaletteOpen,
    isSettingsOpen,
    setSettingsOpen
  } = useUIStore();
  const [activeFolder, setActiveFolder] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedParticipants, setSelectedParticipants] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [activeTab, setActiveTab] = useState("chats");
  const [savedContactIds, setSavedContactIds] = useState([]);
  const [allWorkspaceUsers, setAllWorkspaceUsers] = useState([]);
  const [hasLoadedWorkspaceUsers, setHasLoadedWorkspaceUsers] = useState(false);
  const [isContactsLoading, setIsContactsLoading] = useState(false);
  const [quickAddEmail, setQuickAddEmail] = useState("");
  const [quickAddError, setQuickAddError] = useState("");
  const [quickAddSuccess, setQuickAddSuccess] = useState("");
  const [quickAddFoundUser, setQuickAddFoundUser] = useState(null);
  const [isQuickSearching, setIsQuickSearching] = useState(false);
  useEffect(() => {
    if (user?.id) {
      const key = `contacts_${user.id}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setSavedContactIds(Array.isArray(parsed) ? parsed : []);
        } catch (e) {
          console.error("Failed to parse contacts", e);
          setSavedContactIds([]);
        }
      } else {
        const defaults = user.id.startsWith("usr-")
          ? ["usr-2", "usr-3", "usr-4"].filter((id) => id !== user.id)
          : [];
        setSavedContactIds(defaults);
        localStorage.setItem(key, JSON.stringify(defaults));
      }
    }
  }, [user?.id]);

  // Prune stale or non-existent contact IDs (e.g. old demo IDs) once workspace users load
  useEffect(() => {
    if (!user?.id || !hasLoadedWorkspaceUsers) return;
    const validIds = new Set(allWorkspaceUsers.map((u) => u.id));
    const cleaned = savedContactIds.filter((id) => id !== user.id && validIds.has(id));
    if (cleaned.length !== savedContactIds.length) {
      setSavedContactIds(cleaned);
      localStorage.setItem(`contacts_${user.id}`, JSON.stringify(cleaned));
    }
  }, [user?.id, hasLoadedWorkspaceUsers, allWorkspaceUsers, savedContactIds]);

  // Automatically add accepted direct chat participants to contacts list
  useEffect(() => {
    if (user?.id && conversations.length > 0) {
      const activeDirectChatParticipantIds = conversations
        .filter((c) => c.type === "direct" && c.status === "accepted")
        .map((c) => {
          const other = c.participants.find((p) => p.id !== user?.id);
          return other?.id;
        })
        .filter(Boolean);

      let needsUpdate = false;
      const updated = [...savedContactIds];
      for (const id of activeDirectChatParticipantIds) {
        if (!updated.includes(id)) {
          updated.push(id);
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        setSavedContactIds(updated);
        localStorage.setItem(`contacts_${user.id}`, JSON.stringify(updated));
      }
    }
  }, [user?.id, conversations, savedContactIds]);

  const fetchAllWorkspaceUsers = async () => {
    setIsContactsLoading(true);
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch("/api/users", { headers });
      const data = await res.json();
      if (res.ok && data.success) {
        setAllWorkspaceUsers(data.users);
        setHasLoadedWorkspaceUsers(true);
      }
    } catch (err) {
      console.error("Failed to load users for contacts list:", err);
    } finally {
      setIsContactsLoading(false);
    }
  };

  const savedContacts = allWorkspaceUsers.filter(
    (u) => u.id !== user?.id && savedContactIds.includes(u.id)
  );
  useEffect(() => {
    if (user?.id) {
      fetchAllWorkspaceUsers();
    }
  }, [user?.id]);
  const handleAddContact = (contactId) => {
    if (savedContactIds.includes(contactId)) return;
    const updated = [...savedContactIds, contactId];
    setSavedContactIds(updated);
    if (user?.id) {
      localStorage.setItem(`contacts_${user.id}`, JSON.stringify(updated));
    }
  };
  const handleRemoveContact = (contactId) => {
    const updated = savedContactIds.filter((id) => id !== contactId);
    setSavedContactIds(updated);
    if (user?.id) {
      localStorage.setItem(`contacts_${user.id}`, JSON.stringify(updated));
    }
  };
  const handleQuickAddContact = async (e) => {
    e.preventDefault();
    setQuickAddError("");
    setQuickAddSuccess("");
    setQuickAddFoundUser(null);
    const email = quickAddEmail.trim().toLowerCase();
    if (!email) return;
    if (email === user?.email.toLowerCase()) {
      setQuickAddError("You cannot add yourself as a contact.");
      return;
    }
    setIsQuickSearching(true);
    try {
      const found = allWorkspaceUsers.find((u) => u.email.toLowerCase() === email);
      if (found) {
        setQuickAddFoundUser(found);
      } else {
        const headers = useAuthStore.getState().getAuthHeader();
        const res = await fetch(`/api/users?q=${encodeURIComponent(email)}`, { headers });
        const data = await res.json();
        if (res.ok && data.success && data.users.length > 0) {
          const backendFound = data.users.find((u) => u.email.toLowerCase() === email);
          if (backendFound) {
            setQuickAddFoundUser(backendFound);
          } else {
            setQuickAddError("No registered user found with this email.");
          }
        } else {
          setQuickAddError("No registered user found with this email.");
        }
      }
    } catch (err) {
      setQuickAddError("Failed to search for user.");
    } finally {
      setIsQuickSearching(false);
    }
  };
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const headers = useAuthStore.getState().getAuthHeader();
        const res = await fetch(`/api/users?q=${encodeURIComponent(searchQuery)}`, { headers });
        const data = await res.json();
        if (res.ok && data.success) {
          setSearchResults(data.users);
        }
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);
  const openGroupModal = async () => {
    setIsGroupModalOpen(true);
    try {
      const headers = useAuthStore.getState().getAuthHeader();
      const res = await fetch("/api/users", { headers });
      const data = await res.json();
      if (res.ok && data.success) {
        setAllUsers(data.users);
      }
    } catch (err) {
      console.error("Failed to load users for group:", err);
    }
  };
  const handleStartDirectChat = async (targetUser) => {
    setSearchQuery("");
    setSearchResults([]);
    const convId = await createDirectConversation(targetUser.id);
    if (convId) {
      setSettingsOpen(false);
      setActiveTab("chats");
      setActiveFolder("requests");
      selectConversation(convId);
    }
  };
  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedParticipants.length === 0) return;
    const convId = await createGroupConversation(groupName, selectedParticipants);
    if (convId) {
      setSettingsOpen(false);
      selectConversation(convId);
      setGroupName("");
      setSelectedParticipants([]);
      setIsGroupModalOpen(false);
    }
  };
  const handleToggleParticipant = (pId) => {
    if (selectedParticipants.includes(pId)) {
      setSelectedParticipants(selectedParticipants.filter((id) => id !== pId));
    } else {
      setSelectedParticipants([...selectedParticipants, pId]);
    }
  };
  const formatTime = (isoString) => {
    if (!isoString) return "";
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };
  return <div className="w-full md:w-80 lg:w-[21rem] h-full border-r border-slate-200/50 dark:border-white/10 glass-sidebar flex flex-col shrink-0 select-none shadow-sm transition-colors duration-150 relative z-20">
      {
    /* Current User Header */
  }
      <div className="p-3 sm:p-4 border-b border-slate-200/40 dark:border-white/10 flex items-center justify-between gap-2 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="relative shrink-0">
            <img
              src={user?.avatar || getAnimalAvatar(user?.name)}
              alt={user?.name}
              className="h-10 w-10 rounded-full object-cover border border-white/60 dark:border-slate-700 ring-2 ring-indigo-500/20 dark:ring-white/10 shadow-sm bg-slate-100 dark:bg-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-sm" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate tracking-tight">{user?.name}</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {
    /* Command Palette Button */
  }
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="btn-spring text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition cursor-pointer"
            title="Command Palette (Cmd+K)"
          >
            <Keyboard className="h-4.5 w-4.5" />
          </button>

          {
    /* Theme Toggle Button */
  }
          <button
            onClick={toggleDarkMode}
            className="btn-spring text-slate-400 dark:text-slate-500 hover:text-amber-500 dark:hover:text-amber-400 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition cursor-pointer"
            title={isDarkMode ? "Activate Light Mode" : "Activate Dark Mode"}
          >
            {isDarkMode ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          {
    /* Settings Gear Button */
  }
          <button
            onClick={() => setSettingsOpen(!isSettingsOpen)}
            className={`btn-spring p-2 rounded-xl transition cursor-pointer ${isSettingsOpen ? "text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/60 shadow-sm" : "text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white/60 dark:hover:bg-slate-800/60"}`}
            title="System Settings"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>

          <button
            onClick={() => {
              if (activeConversationId) {
                emitTypingStop(activeConversationId);
              }
              logout();
            }}
            className="btn-spring text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 p-2 rounded-xl hover:bg-rose-50/60 dark:hover:bg-rose-950/30 transition cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {
    /* Navigation Tools & Search */
  }
      <div className="px-4 py-3 space-y-2 border-b border-slate-200/40 dark:border-white/10 bg-white/20 dark:bg-slate-900/20 backdrop-blur-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400 z-10 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="glass-input w-full rounded-xl py-2 pl-9 pr-8 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 outline-none transition"
          />
          {searchQuery && <button
            onClick={() => {
              setSearchQuery("");
              setSearchResults([]);
            }}
            className="btn-spring absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>}
        </div>

        <button
          onClick={openGroupModal}
          className="btn-spring w-full py-2 px-3 bg-gradient-to-r from-blue-600/10 via-indigo-600/15 to-indigo-600/10 hover:from-blue-600/20 hover:to-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 dark:border-indigo-500/30 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Group Chat
        </button>
      </div>

      {
    /* Tab Selector */
  }
      <div className="flex border-b border-slate-200/40 dark:border-white/10 p-1.5 gap-1.5 bg-slate-100/40 dark:bg-slate-900/30 shrink-0 backdrop-blur-sm">
        <button
          onClick={() => setActiveTab("chats")}
          className={`btn-spring flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === "chats" ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-white/60 dark:border-slate-700/60" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40"}`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          Chats
          {conversations.filter(c => !(c.type === "direct" && c.status === "pending")).length > 0 && <span className="ml-1 px-1.5 py-0.5 text-[9px] bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full font-bold shadow-xs">
              {conversations.filter(c => !(c.type === "direct" && c.status === "pending")).length}
            </span>}
        </button>
        <button
          onClick={() => setActiveTab("contacts")}
          className={`btn-spring flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === "contacts" ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-white/60 dark:border-slate-700/60" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/40 dark:hover:bg-slate-800/40"}`}
        >
          <Users className="h-3.5 w-3.5" />
          Contacts
          {savedContacts.length > 0 && <span className="ml-1 px-1.5 py-0.5 text-[9px] bg-indigo-600 text-white rounded-full font-semibold">
              {savedContacts.length}
            </span>}
        </button>
      </div>

      {
    /* Category Folders / Labels Row (Only visible for Chats tab) */
  }
      {activeTab === "chats" && <div className="px-3 py-2 border-b border-slate-200/40 dark:border-white/10 flex items-center gap-1.5 bg-slate-50/30 dark:bg-slate-900/10 overflow-x-auto scrollbar-none shrink-0 backdrop-blur-sm">
          {["all", "direct", "group", "muted", "requests"].map((folder) => {
            const label = folder.charAt(0).toUpperCase() + folder.slice(1);
            const isFolderSelected = activeFolder === folder;
            const isRequests = folder === "requests";
            const reqCount = isRequests ? conversations.filter(c => c.type === "direct" && c.status === "pending").length : 0;
            const incomingReqCount = isRequests ? conversations.filter(c => c.type === "direct" && c.status === "pending" && c.requestSenderId !== user?.id).length : 0;

            return (
              <button
                key={folder}
                onClick={() => setActiveFolder(folder)}
                className={`btn-spring py-1 px-3 rounded-full text-[10px] font-bold tracking-tight shrink-0 transition cursor-pointer flex items-center gap-1.5 ${
                  isFolderSelected 
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25" 
                    : "glass-surface text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800/80"
                }`}
              >
                <span>{label}</span>
                {isRequests && reqCount > 0 && (
                  <span className={`px-1.5 py-0.5 text-[9px] rounded-full font-bold leading-none ${
                    incomingReqCount > 0 
                      ? "bg-rose-500 text-white animate-pulse" 
                      : isFolderSelected 
                        ? "bg-white/20 text-white" 
                        : "bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400"
                  }`}>
                    {reqCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>}

      {
    /* Main Lists Space */
  }
      <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 relative bg-transparent transition-colors duration-150">
        {
    /* Search Results Dropdown-view */
  }
        {searchQuery.trim().length > 0 ? <div className="absolute inset-0 bg-white dark:bg-slate-900 z-10 flex flex-col">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-widest uppercase">
              Search Results
            </div>
            {isSearching ? <div className="flex-1 flex items-center justify-center p-6 text-slate-500 text-xs gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Searching workspace...
              </div> : searchResults.length === 0 ? <div className="flex-1 flex items-center justify-center p-6 text-slate-500 text-xs">
                No users found matching query
              </div> : <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {searchResults.map((su) => {
    const isContact = savedContactIds.includes(su.id);
    const isOnline = onlineUsers.includes(su.id);
    return <div
      key={su.id}
      className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 flex items-center justify-between gap-3 text-left transition"
    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <img
                            src={su.avatar || getAnimalAvatar(su.name)}
                            alt={su.name}
      className="h-9 w-9 rounded-full object-cover bg-slate-100 border border-slate-200"
      referrerPolicy="no-referrer"
    />
                          <div className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${isOnline ? "bg-emerald-500" : "bg-slate-300"}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">{su.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{su.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
      onClick={() => handleStartDirectChat(su)}
      className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
      title="Send Chat Request"
    >
                          <Send className="h-3 w-3" />
                          <span>Send Request</span>
                        </button>
                        
                        {!isContact && su.id !== user?.id && <button
      onClick={() => {
        handleAddContact(su.id);
        fetchAllWorkspaceUsers();
      }}
      className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-850 rounded-lg transition cursor-pointer border border-slate-200 dark:border-slate-700"
      title="Add to Contacts"
    >
                            <Plus className="h-3.5 w-3.5" />
                          </button>}
                      </div>
                    </div>;
  })}
              </div>}
          </div> : null}

        {
    /* Contacts or Chats view */
  }
        {activeTab === "contacts" ? <div className="space-y-4 px-3.5 py-3.5 animate-fade-in">
            {
    /* Quick Add Form */
  }
            <form onSubmit={handleQuickAddContact} className="space-y-1.5 mb-2 bg-slate-50/50 dark:bg-slate-800/20 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                Search Contact by Email
              </label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
    type="email"
    value={quickAddEmail}
    onChange={(e) => setQuickAddEmail(e.target.value)}
    placeholder="Enter email address..."
    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/10 rounded-lg py-1.5 pl-8 pr-3 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none transition"
  />
                </div>
                <button
    type="submit"
    disabled={isQuickSearching}
    className="px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition flex items-center justify-center cursor-pointer shrink-0"
  >
                  {isQuickSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </button>
              </div>
              {quickAddError && <p className="text-[10px] text-rose-500 font-medium px-0.5">{quickAddError}</p>}
              {quickAddSuccess && <p className="text-[10px] text-emerald-600 font-medium px-0.5">{quickAddSuccess}</p>}
            </form>

            {
    /* Display searched user preview with buttons */
  }
            {quickAddFoundUser && <div className="p-3 bg-indigo-50/30 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 tracking-wider uppercase">
                    Searched User Found
                  </span>
                  <button
    onClick={() => setQuickAddFoundUser(null)}
    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                
                <div className="flex items-center gap-2.5">
                  <img
                    src={quickAddFoundUser.avatar || getAnimalAvatar(quickAddFoundUser.name)}
                    alt={quickAddFoundUser.name}
    className="h-9 w-9 rounded-full object-cover border border-slate-200 bg-slate-100"
    referrerPolicy="no-referrer"
  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {quickAddFoundUser.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {quickAddFoundUser.email}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
    onClick={() => {
      handleStartDirectChat(quickAddFoundUser);
      setQuickAddFoundUser(null);
      setQuickAddEmail("");
    }}
    className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Request</span>
                  </button>
                </div>
              </div>}

            {
    /* Contacts Lists */
  }
            <div className="space-y-4">
              {
    /* My Contacts */
  }
              <div>
                <div className="px-1 text-[10px] font-bold text-slate-400 tracking-widest uppercase mb-1.5 flex items-center justify-between">
                  <span>My Contacts ({savedContacts.length})</span>
                </div>
                {savedContacts.length === 0 ? <p className="text-[11px] text-slate-400 dark:text-slate-500 italic py-2 px-1 text-center bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-slate-800 border-dashed">
                    No contacts saved yet.
                  </p> : <div className="space-y-1 font-sans">
                    {savedContacts.map((u) => {
    const isOnline = onlineUsers.includes(u.id);
    return <div
      key={u.id}
      className="p-2 flex items-center justify-between rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/40 border border-transparent transition"
    >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="relative shrink-0">
                                <img
                                  src={u.avatar || getAnimalAvatar(u.name)}
                                  alt={u.name}
      className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-slate-100"
      referrerPolicy="no-referrer"
    />
                                <div className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${isOnline ? "bg-emerald-500" : "bg-slate-300"}`} />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{u.name}</p>
                                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{u.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
      onClick={() => handleStartDirectChat(u)}
      className="p-1.5 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg transition cursor-pointer"
      title="Send Message"
    >
                                <MessageSquare className="h-4 w-4" />
                              </button>
                              <button
      onClick={() => handleRemoveContact(u.id)}
      className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer"
      title="Remove Contact"
    >
                                <UserMinus className="h-4 w-4" />
                              </button>
                            </div>
                          </div>;
  })}
                  </div>}
              </div>


            </div>
          </div> : (
    /* Conversations List */
    <div className="space-y-0.5 px-2 py-2">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-widest uppercase flex items-center justify-between">
              <span>Conversations</span>
              <div className="flex items-center gap-1.5">
                {activeFolder === "requests" && (
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      const btn = e.currentTarget;
                      btn.classList.add("animate-spin");
                      await fetchConversations();
                      setTimeout(() => btn.classList.remove("animate-spin"), 600);
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                    title="Refresh Requests"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
                {activeFolder !== "all" && <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-[8px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {activeFolder}
                  </span>}
              </div>
            </div>
            {conversations.length === 0 ? <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs space-y-1">
                <MessageSquare className="h-8 w-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                <p className="font-semibold">No active conversations</p>
                <p className="text-[10px] text-slate-400">Search users above to start a chat</p>
              </div> : (() => {
      const filtered = conversations.filter((c) => {
        const isPendingRequest = c.type === "direct" && c.status === "pending";
        if (activeFolder === "requests") {
          return isPendingRequest;
        }
        if (isPendingRequest) {
          return false;
        }
        if (activeFolder === "direct") return c.type === "direct";
        if (activeFolder === "group") return c.type === "group";
        if (activeFolder === "muted") return mutedConversationIds.includes(c.id);
        return true;
      });
      const sorted = [...filtered].sort((a, b) => {
        const aPinned = pinnedConversationIds.includes(a.id);
        const bPinned = pinnedConversationIds.includes(b.id);
        if (aPinned && !bPinned) return -1;
        if (!aPinned && bPinned) return 1;
        const aTime = new Date(a.lastMessage?.createdAt || a.createdAt).getTime();
        const bTime = new Date(b.lastMessage?.createdAt || b.createdAt).getTime();
        return bTime - aTime;
      });
      if (sorted.length === 0) {
        return <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                      No conversations in "{activeFolder}"
                    </div>;
      }
      return sorted.map((c) => {
        let displayTitle = c.groupName || "Chat Room";
        let displayAvatar = getAnimalAvatar("chat");
        let isOnline = false;
        if (c.type === "direct") {
          const other = c.participants.find((p) => p.id !== user?.id);
          if (other) {
            displayTitle = other.name;
            displayAvatar = other.avatar || displayAvatar;
            isOnline = onlineUsers.includes(other.id);
          }
        } else {
          displayAvatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(c.groupName || "")}`;
        }
        const typingIds = typingUsers[c.id] || [];
        const isSomeoneTyping = typingIds.length > 0;
        const isSelected = activeConversationId === c.id;
        const isMuted = mutedConversationIds.includes(c.id);
        const isPinned = pinnedConversationIds.includes(c.id);
        let typingText = "typing...";
        let previewText = c.lastMessage?.text || "No messages yet";
        if (c.type === "direct" && c.status === "pending") {
          previewText = c.requestSenderId === user?.id ? "Waiting for acceptance..." : "Wants to start a chat with you";
        } else if (c.lastMessage?.text?.startsWith('{"replyTo":')) {
          try {
            const parsed = JSON.parse(c.lastMessage.text);
            previewText = parsed.text;
          } catch (e) {
          }
        }
        return <div key={c.id} className="relative group/item">
                      <button
          onClick={() => {
            setSettingsOpen(false);
            selectConversation(c.id);
          }}
          className={`w-full p-3 flex items-center gap-3 rounded-2xl cursor-pointer transition-all duration-200 relative spring-tactile ${
            isSelected
              ? "bg-gradient-to-r from-blue-600/15 via-indigo-600/20 to-indigo-600/10 dark:from-blue-600/25 dark:via-indigo-600/25 dark:to-indigo-600/15 border border-indigo-500/30 dark:border-indigo-400/30 shadow-sm"
              : "hover:bg-white/50 dark:hover:bg-slate-800/40 border border-transparent hover:border-white/20 dark:hover:border-white/5"
          }`}
        >
                        <div className="relative shrink-0 mt-0.5">
                          <img
          src={displayAvatar}
          alt={displayTitle}
          className="h-10 w-10 rounded-full object-cover bg-slate-100 dark:bg-slate-800 border border-white/40 dark:border-white/10 shadow-sm"
          referrerPolicy="no-referrer"
        />
                          {c.type === "direct" && isOnline && <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-sm" />}
                        </div>
                        <div className="min-w-0 flex-1 pr-4">
                          <div className="flex items-center justify-between gap-1">
                            <p className={`text-sm truncate flex items-center gap-1.5 ${isSelected ? "font-bold text-indigo-950 dark:text-indigo-200" : "font-semibold text-slate-700 dark:text-slate-300"}`}>
                              <span className="truncate">{displayTitle}</span>
                              {isPinned && <Pin className="h-3 w-3 text-indigo-600 dark:text-indigo-400 rotate-45 shrink-0 fill-indigo-600" />}
                              {isMuted && <VolumeX className="h-3 w-3 text-slate-400 dark:text-slate-500 shrink-0" />}
                              {c.type === "direct" && c.status === "pending" && (c.requestSenderId === user?.id ? <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold tracking-wide shrink-0 border border-slate-200/50 dark:border-slate-700/50">
                                    Sent
                                  </span> : <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold tracking-wide shrink-0 animate-pulse shadow-sm shadow-indigo-500/30">
                                    Request
                                  </span>)}
                            </p>
                            <p className={`text-[10px] shrink-0 ${isSelected ? "text-indigo-600 dark:text-indigo-400 font-semibold" : "text-slate-400 dark:text-slate-500"}`}>
                              {formatTime(c.lastMessage?.createdAt || c.createdAt)}
                            </p>
                          </div>

                          {isSomeoneTyping ? <p className="text-xs text-indigo-700 dark:text-indigo-400 font-semibold truncate mt-0.5 animate-pulse">
                              {typingText}
                            </p> : <p className={`text-xs truncate mt-0.5 ${isSelected ? "text-indigo-700/80 dark:text-indigo-300/80 font-medium" : "text-slate-500 dark:text-slate-400"}`}>
                              {previewText}
                            </p>}
                        </div>
                      </button>

                      {
          /* Hover Quick-Action Menu for Pin / Mute */
        }
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/item:opacity-100 flex items-center gap-0.5 glass-surface rounded-xl shadow-lg border border-white/40 dark:border-white/10 p-1 transition duration-150 z-10 backdrop-blur-md">
                        <button
          onClick={(e) => {
            e.stopPropagation();
            togglePinConversation(c.id);
          }}
          className={`p-1.5 rounded-lg btn-spring text-slate-400 ${isPinned ? "text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50/50 dark:bg-indigo-950/40" : "hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50"}`}
          title={isPinned ? "Unpin Conversation" : "Pin Conversation"}
        >
                          <Pin className={`h-3.5 w-3.5 ${isPinned ? "fill-indigo-600 dark:fill-indigo-400 rotate-45" : ""}`} />
                        </button>
                        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleMuteConversation(c.id);
          }}
          className={`p-1.5 rounded-lg btn-spring text-slate-400 ${isMuted ? "text-rose-500 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/40" : "hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50"}`}
          title={isMuted ? "Unmute Conversation" : "Mute Conversation"}
        >
                          <VolumeX className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>;
      });
    })()}
          </div>
  )}
      </div>

      {
    /* Create Group Modal */
  }
      {isGroupModalOpen && <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-surface border border-white/30 dark:border-white/10 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-950 dark:text-white flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/30">
                  <Users className="h-4 w-4" />
                </div>
                New Group Chat
              </h3>
              <button
    onClick={() => setIsGroupModalOpen(false)}
    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl transition hover:bg-white/40 dark:hover:bg-slate-800/40 btn-spring"
  >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">Group Name</label>
                <input
    type="text"
    value={groupName}
    onChange={(e) => setGroupName(e.target.value)}
    placeholder="e.g. Design Sync"
    className="w-full glass-input rounded-xl py-2.5 px-3.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 outline-none transition"
  />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 tracking-wider uppercase mb-1.5">Select Members</label>
                <div className="border border-white/20 dark:border-white/10 rounded-2xl max-h-48 overflow-y-auto divide-y divide-white/10 dark:divide-white/5 bg-white/40 dark:bg-slate-800/40 backdrop-blur-md">
                  {allUsers.filter((au) => savedContactIds.includes(au.id)).length === 0 ? <div className="p-4 text-center text-xs text-slate-400">
                      No contacts available
                    </div> : allUsers.filter((au) => savedContactIds.includes(au.id)).map((au) => {
    const isSelected = selectedParticipants.includes(au.id);
    return <button
      key={au.id}
      type="button"
      onClick={() => handleToggleParticipant(au.id)}
      className="w-full py-2.5 px-3 hover:bg-white/50 dark:hover:bg-slate-700/50 flex items-center justify-between text-left transition spring-tactile"
    >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={au.avatar || getAnimalAvatar(au.name)}
                              alt={au.name}
      className="h-7 w-7 rounded-full object-cover border border-white/30 dark:border-white/10 bg-slate-100 shadow-sm"
      referrerPolicy="no-referrer"
    />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{au.name}</p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{au.email}</p>
                            </div>
                          </div>
                          <div className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 transition ${isSelected ? "bg-gradient-to-br from-blue-600 to-indigo-600 border-indigo-600 text-white shadow-sm" : "border-slate-300 dark:border-slate-600 bg-white/70 dark:bg-slate-800/70"}`}>
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </div>
                        </button>;
  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
    onClick={() => setIsGroupModalOpen(false)}
    className="flex-1 py-2.5 glass-surface border border-white/20 dark:border-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer btn-spring hover:bg-white/60 dark:hover:bg-slate-800/60"
  >
                Cancel
              </button>
              <button
    onClick={handleCreateGroup}
    disabled={!groupName.trim() || selectedParticipants.length === 0}
    className="flex-1 py-2.5 btn-cobalt btn-spring disabled:opacity-40 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md shadow-indigo-500/20"
  >
                Create Group
              </button>
            </div>
          </div>
        </div>}
    </div>;
}
