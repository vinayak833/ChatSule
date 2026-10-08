import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { DBUser as rawUser, DBConversation as rawConv, DBMessage as rawMsg, DBNotification as rawNotif } from "../models/schemas.js";
const DBUser = rawUser;
const DBConversation = rawConv;
const DBMessage = rawMsg;
const DBNotification = rawNotif;
class DbService {
  static {
    this.isConnected = false;
  }
  static {
    this.mongoUri = process.env.MONGODB_URI || "";
  }
  static {
    // In-Memory Database Fallbacks
    this.memUsers = [];
  }
  static {
    this.memConversations = [];
  }
  static {
    this.memMessages = [];
  }
  static {
    this.memNotifications = [];
  }
  static async connect() {
    if (this.isConnected) return true;
    if (!this.mongoUri) {
      console.log("\u26A0\uFE0F [DbService] No MONGODB_URI environment variable detected. Running in In-Memory Mode.");
      this.seedFallbackData();
      return false;
    }
    try {
      await mongoose.connect(this.mongoUri, {
        serverSelectionTimeoutMS: 5e3
      });
      this.isConnected = true;
      console.log("✅ [DbService] Connected to MongoDB successfully.");
      await this.seedMongoData();
      return true;
    } catch (err) {
      console.error("❌ [DbService] MongoDB Connection Error:", err.message);
      console.log("⚠️ [DbService] Falling back to In-Memory Mode.");
      this.seedFallbackData();
      return false;
    }
  }
  static isMongooseConnected() {
    return this.isConnected;
  }
  static async seedMongoData() {
    try {
      const demoUsers = [
        { name: "Ada Lovelace", email: "ada@example.com", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150" },
        { name: "Alan Turing", email: "alan@example.com", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150" },
        { name: "Grace Hopper", email: "grace@example.com", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150" },
        { name: "Alex Morgan", email: "alex@example.com", avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150" },
        { name: "Gemini AI Assistant", email: "gemini@example.com", avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&h=150" }
      ];
      for (const du of demoUsers) {
        const existing = await DBUser.findOne({ email: du.email });
        if (!existing) {
          const passwordHash = await bcrypt.hash("password123", 10);
          await DBUser.create({
            name: du.name,
            email: du.email,
            password: passwordHash,
            avatar: du.avatar,
            status: "online",
            preferences: this.defaultPrefs,
            blockedUsers: [],
            twoFactorEnabled: false,
            isActive: true
          });
        }
      }
    } catch (e) {
      console.error("[DbService] Error seeding Mongo demo users:", e.message);
    }
  }
  // Pre-seed some mock users for the Demo mode so users can chat immediately!
  static seedFallbackData() {
    if (this.memUsers.length > 0) return;
    const defaultUsers = [
      { id: "usr-1", name: "Ada Lovelace", email: "ada@example.com", passwordHash: "hash", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150", status: "online", lastSeen: (/* @__PURE__ */ new Date()).toISOString() },
      { id: "usr-2", name: "Alan Turing", email: "alan@example.com", passwordHash: "hash", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150", status: "offline", lastSeen: new Date(Date.now() - 36e5).toISOString() },
      { id: "usr-3", name: "Grace Hopper", email: "grace@example.com", passwordHash: "hash", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150", status: "online", lastSeen: (/* @__PURE__ */ new Date()).toISOString() },
      { id: "usr-4", name: "Gemini AI Assistant", email: "gemini@example.com", passwordHash: "hash", avatar: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&h=150", status: "online", lastSeen: (/* @__PURE__ */ new Date()).toISOString() },
      { id: "usr-5", name: "Alex Morgan", email: "alex@example.com", passwordHash: "hash", avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&h=150", status: "online", lastSeen: (/* @__PURE__ */ new Date()).toISOString() }
    ];
    for (const u of defaultUsers) {
      const hash = bcrypt.hashSync("password123", 10);
      u.passwordHash = hash;
      this.memUsers.push(u);
    }
    const conv1 = {
      id: "conv-1",
      type: "group",
      participants: ["usr-1", "usr-2", "usr-3", "usr-4", "usr-5"],
      groupName: "Tech Innovators",
      groupAdmin: "usr-1",
      lastMessage: { text: "Welcome to our real-time group chat!", senderId: "usr-1", createdAt: (/* @__PURE__ */ new Date()).toISOString() },
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.memConversations.push(conv1);
    this.memMessages.push({
      id: "msg-1",
      conversationId: "conv-1",
      senderId: "usr-1",
      content: "Welcome to our real-time group chat!",
      attachments: [],
      reactions: [],
      readBy: ["usr-1"],
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
  static {
    // --- USER OPERATIONS ---
    this.defaultPrefs = {
      theme: "system",
      accentColor: null,
      fontSize: "medium",
      readReceiptsEnabled: true,
      lastSeenVisibility: "everyone",
      notificationsEnabled: true,
      notificationPreviewEnabled: true,
      soundEnabled: true,
      autoDownloadMedia: true,
      mutedConversations: []
    };
  }
  static async createUser(name, email, passwordPlain, avatar) {
    const passwordHash = await bcrypt.hash(passwordPlain, 10);
    if (this.isConnected) {
      const user = new DBUser({
        name,
        email,
        password: passwordHash,
        avatar: avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        status: "offline",
        preferences: this.defaultPrefs,
        blockedUsers: [],
        twoFactorEnabled: false,
        isActive: true
      });
      await user.save();
      return user.toJSON();
    } else {
      const exists = this.memUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (exists) {
        throw new Error("User with this email already exists.");
      }
      const newUser = {
        id: `usr-${Date.now()}`,
        name,
        email: email.toLowerCase(),
        passwordHash,
        avatar: avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        status: "offline",
        lastSeen: (/* @__PURE__ */ new Date()).toISOString(),
        preferences: { ...this.defaultPrefs },
        blockedUsers: [],
        twoFactorEnabled: false,
        isActive: true,
        pendingEmail: "",
        emailVerificationToken: "",
        emailVerificationTokenExpires: null
      };
      this.memUsers.push(newUser);
      const { passwordHash: _, ...userWithoutPass } = newUser;
      return userWithoutPass;
    }
  }
  static async findUserByEmail(email) {
    if (this.isConnected) {
      const user = await DBUser.findOne({ email: email.toLowerCase() });
      if (!user) return null;
      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        passwordHash: user.password,
        avatar: user.avatar,
        bio: user.bio || "",
        status: user.status,
        lastSeen: user.lastSeen ? user.lastSeen.toISOString() : null,
        preferences: user.preferences || { ...this.defaultPrefs },
        blockedUsers: user.blockedUsers ? user.blockedUsers.map((b) => b.toString()) : [],
        twoFactorEnabled: user.twoFactorEnabled,
        twoFactorSecret: user.twoFactorSecret,
        backupCodes: user.backupCodes,
        isActive: user.isActive !== false,
        pendingEmail: user.pendingEmail,
        emailVerificationToken: user.emailVerificationToken,
        emailVerificationTokenExpires: user.emailVerificationTokenExpires
      };
    } else {
      const user = this.memUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (!user) return null;
      return {
        ...user,
        preferences: user.preferences || { ...this.defaultPrefs },
        blockedUsers: user.blockedUsers || []
      };
    }
  }
  static async findUserById(id) {
    if (this.isConnected) {
      try {
        const user = await DBUser.findById(id);
        if (!user) return null;
        const json = user.toJSON();
        json.preferences = json.preferences || { ...this.defaultPrefs };
        json.blockedUsers = json.blockedUsers ? json.blockedUsers.map((b) => b.toString()) : [];
        return json;
      } catch {
        return null;
      }
    } else {
      const user = this.memUsers.find((u) => u.id === id);
      if (!user) return null;
      const { passwordHash: _, ...userWithoutPass } = user;
      return {
        ...userWithoutPass,
        preferences: userWithoutPass.preferences || { ...this.defaultPrefs },
        blockedUsers: userWithoutPass.blockedUsers || []
      };
    }
  }
  static async findUserByIdWithSecrets(id) {
    if (this.isConnected) {
      try {
        const user = await DBUser.findById(id);
        if (!user) return null;
        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          bio: user.bio || "",
          status: user.status,
          lastSeen: user.lastSeen ? user.lastSeen.toISOString() : null,
          passwordHash: user.password,
          preferences: user.preferences || { ...this.defaultPrefs },
          blockedUsers: user.blockedUsers ? user.blockedUsers.map((b) => b.toString()) : [],
          twoFactorEnabled: user.twoFactorEnabled,
          twoFactorSecret: user.twoFactorSecret,
          backupCodes: user.backupCodes,
          isActive: user.isActive !== false,
          pendingEmail: user.pendingEmail,
          emailVerificationToken: user.emailVerificationToken,
          emailVerificationTokenExpires: user.emailVerificationTokenExpires
        };
      } catch {
        return null;
      }
    } else {
      const user = this.memUsers.find((u) => u.id === id);
      if (!user) return null;
      return {
        ...user,
        preferences: user.preferences || { ...this.defaultPrefs },
        blockedUsers: user.blockedUsers || []
      };
    }
  }
  static async findUserByVerificationToken(token) {
    if (this.isConnected) {
      try {
        const user = await DBUser.findOne({ emailVerificationToken: token });
        if (!user) return null;
        return user.toJSON();
      } catch {
        return null;
      }
    } else {
      const user = this.memUsers.find((u) => u.emailVerificationToken === token);
      if (!user) return null;
      const { passwordHash: _, ...userWithoutPass } = user;
      return userWithoutPass;
    }
  }
  static async updateUser(id, updates) {
    if (this.isConnected) {
      try {
        const user = await DBUser.findById(id);
        if (!user) return null;
        if (updates.name !== void 0) user.name = updates.name;
        if (updates.email !== void 0) user.email = updates.email;
        if (updates.passwordHash !== void 0) user.password = updates.passwordHash;
        if (updates.avatar !== void 0) user.avatar = updates.avatar;
        if (updates.bio !== void 0) user.bio = updates.bio;
        if (updates.status !== void 0) user.status = updates.status;
        if (updates.lastSeen !== void 0) user.lastSeen = updates.lastSeen;
        if (updates.preferences !== void 0) {
          const currentPrefs = user.preferences ? user.preferences.toObject() : { ...DbService.defaultPrefs };
          user.preferences = { ...currentPrefs, ...updates.preferences };
        }
        if (updates.blockedUsers !== void 0) {
          user.blockedUsers = updates.blockedUsers.map((b) => new mongoose.Types.ObjectId(b));
        }
        if (updates.twoFactorEnabled !== void 0) user.twoFactorEnabled = updates.twoFactorEnabled;
        if (updates.twoFactorSecret !== void 0) user.twoFactorSecret = updates.twoFactorSecret;
        if (updates.backupCodes !== void 0) user.backupCodes = updates.backupCodes;
        if (updates.isActive !== void 0) user.isActive = updates.isActive;
        if (updates.pendingEmail !== void 0) user.pendingEmail = updates.pendingEmail;
        if (updates.emailVerificationToken !== void 0) user.emailVerificationToken = updates.emailVerificationToken;
        if (updates.emailVerificationTokenExpires !== void 0) user.emailVerificationTokenExpires = updates.emailVerificationTokenExpires;
        await user.save();
        return user.toJSON();
      } catch (err) {
        console.error("Error in updateUser:", err);
        return null;
      }
    } else {
      const idx = this.memUsers.findIndex((u) => u.id === id);
      if (idx === -1) return null;
      const user = this.memUsers[idx];
      const updatedUser = {
        ...user,
        ...updates,
        preferences: updates.preferences ? { ...user.preferences, ...updates.preferences } : user.preferences
      };
      this.memUsers[idx] = updatedUser;
      const { passwordHash: _, ...userWithoutPass } = updatedUser;
      return userWithoutPass;
    }
  }
  static async getUsers() {
    if (this.isConnected) {
      const users = await DBUser.find({});
      return users.map((u) => {
        const json = u.toJSON();
        json.preferences = json.preferences || { ...this.defaultPrefs };
        json.blockedUsers = json.blockedUsers ? json.blockedUsers.map((b) => b.toString()) : [];
        return json;
      });
    } else {
      return this.memUsers.map(({ passwordHash: _, ...userWithoutPass }) => ({
        ...userWithoutPass,
        preferences: userWithoutPass.preferences || { ...this.defaultPrefs },
        blockedUsers: userWithoutPass.blockedUsers || []
      }));
    }
  }
  static async updateUserStatus(id, status) {
    const lastSeen = (/* @__PURE__ */ new Date()).toISOString();
    if (this.isConnected) {
      try {
        await DBUser.findByIdAndUpdate(id, { status, lastSeen });
      } catch (err) {
        console.error("Error updating user status:", err);
      }
    } else {
      const user = this.memUsers.find((u) => u.id === id);
      if (user) {
        user.status = status;
        user.lastSeen = lastSeen;
      }
    }
  }
  static {
    // --- SESSION OPERATIONS ---
    this.memSessions = [];
  }
  static async createSession(userId, deviceInfo, ipAddress, refreshTokenId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        const session = new DBSession({
          user: new mongoose.Types.ObjectId(userId),
          deviceInfo,
          ipAddress,
          refreshTokenId
        });
        await session.save();
        return session.toJSON();
      } catch (err) {
        console.error("Error creating session:", err);
        return null;
      }
    } else {
      const session = {
        id: `sess-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        user: userId,
        deviceInfo,
        ipAddress,
        refreshTokenId,
        lastActiveAt: (/* @__PURE__ */ new Date()).toISOString(),
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.memSessions.push(session);
      return session;
    }
  }
  static async getSessions(userId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        const sessions = await DBSession.find({ user: new mongoose.Types.ObjectId(userId) }).sort({ lastActiveAt: -1 });
        return sessions.map((s) => s.toJSON());
      } catch {
        return [];
      }
    } else {
      return this.memSessions.filter((s) => s.user === userId).sort((a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime());
    }
  }
  static async findSessionByTokenId(refreshTokenId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        const session = await DBSession.findOne({ refreshTokenId });
        return session ? session.toJSON() : null;
      } catch {
        return null;
      }
    } else {
      return this.memSessions.find((s) => s.refreshTokenId === refreshTokenId) || null;
    }
  }
  static async updateSessionActivity(refreshTokenId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        await DBSession.findOneAndUpdate({ refreshTokenId }, { lastActiveAt: /* @__PURE__ */ new Date() });
      } catch (err) {
        console.error("Error updating session activity:", err);
      }
    } else {
      const sess = this.memSessions.find((s) => s.refreshTokenId === refreshTokenId);
      if (sess) {
        sess.lastActiveAt = (/* @__PURE__ */ new Date()).toISOString();
      }
    }
  }
  static async deleteSession(id) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        const result = await DBSession.findByIdAndDelete(id);
        return !!result;
      } catch {
        return false;
      }
    } else {
      const initialLength = this.memSessions.length;
      this.memSessions = this.memSessions.filter((s) => s.id !== id);
      return this.memSessions.length < initialLength;
    }
  }
  static async deleteSessionByTokenId(refreshTokenId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        const result = await DBSession.findOneAndDelete({ refreshTokenId });
        return !!result;
      } catch {
        return false;
      }
    } else {
      const initialLength = this.memSessions.length;
      this.memSessions = this.memSessions.filter((s) => s.refreshTokenId !== refreshTokenId);
      return this.memSessions.length < initialLength;
    }
  }
  static async deleteOtherSessions(userId, currentTokenId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        await DBSession.deleteMany({
          user: new mongoose.Types.ObjectId(userId),
          refreshTokenId: { $ne: currentTokenId }
        });
      } catch (err) {
        console.error("Error deleting other sessions:", err);
      }
    } else {
      this.memSessions = this.memSessions.filter((s) => s.user !== userId || s.refreshTokenId === currentTokenId);
    }
  }
  static async deleteAllUserSessions(userId) {
    if (this.isConnected) {
      try {
        const { DBSession } = await import("../models/schemas.js");
        await DBSession.deleteMany({ user: new mongoose.Types.ObjectId(userId) });
      } catch (err) {
        console.error("Error deleting all user sessions:", err);
      }
    } else {
      this.memSessions = this.memSessions.filter((s) => s.user !== userId);
    }
  }
  // --- CONVERSATION OPERATIONS ---
  static async createConversation(type, participants, groupName, groupAdmin, status = "accepted", requestSenderId = "") {
    if (this.isConnected) {
      const conversation = new DBConversation({
        type,
        participants: participants.map((p) => new mongoose.Types.ObjectId(p)),
        groupName: groupName || "",
        groupAdmin: groupAdmin ? new mongoose.Types.ObjectId(groupAdmin) : void 0,
        status,
        requestSenderId,
        lastMessage: { text: "", senderId: "", createdAt: /* @__PURE__ */ new Date() }
      });
      await conversation.save();
      const populated = await DBConversation.findById(conversation._id).populate("participants");
      return populated?.toJSON();
    } else {
      const newConv = {
        id: `conv-${Date.now()}`,
        type,
        participants,
        groupName: groupName || "",
        groupAdmin,
        status,
        requestSenderId,
        lastMessage: { text: "", senderId: "", createdAt: (/* @__PURE__ */ new Date()).toISOString() },
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.memConversations.push(newConv);
      return newConv;
    }
  }
  static async acceptConversation(id) {
    if (this.isConnected) {
      const updated = await DBConversation.findByIdAndUpdate(id, { status: "accepted" }, { new: true }).populate("participants");
      return updated?.toJSON() || null;
    } else {
      const idx = this.memConversations.findIndex((c) => c.id === id);
      if (idx !== -1) {
        this.memConversations[idx].status = "accepted";
        const c = this.memConversations[idx];
        const fullParticipants = c.participants.map((pid) => {
          const matched = this.memUsers.find((u) => u.id === pid);
          if (matched) {
            const { passwordHash: _, ...userWithoutPass } = matched;
            return userWithoutPass;
          }
          return { id: pid, name: "Unknown User", email: "" };
        });
        return {
          ...c,
          participants: fullParticipants
        };
      }
      return null;
    }
  }
  static async getConversations(userId) {
    if (this.isConnected) {
      const conversations = await DBConversation.find({
        participants: new mongoose.Types.ObjectId(userId)
      }).populate("participants").sort({ updatedAt: -1 });
      return conversations.map((c) => c.toJSON());
    } else {
      const userConvs = this.memConversations.filter((c) => c.participants.includes(userId));
      return userConvs.map((c) => {
        const fullParticipants = c.participants.map((pid) => {
          const matched = this.memUsers.find((u) => u.id === pid);
          if (matched) {
            const { passwordHash: _, ...userWithoutPass } = matched;
            return userWithoutPass;
          }
          return { id: pid, name: "Unknown User", email: "" };
        });
        return {
          ...c,
          participants: fullParticipants
        };
      }).sort((a, b) => new Date(b.lastMessage?.createdAt || b.createdAt).getTime() - new Date(a.lastMessage?.createdAt || a.createdAt).getTime());
    }
  }
  static async getConversationById(id) {
    if (this.isConnected) {
      try {
        const conversation = await DBConversation.findById(id).populate("participants");
        return conversation?.toJSON() || null;
      } catch {
        return null;
      }
    } else {
      const conv = this.memConversations.find((c) => c.id === id);
      if (!conv) return null;
      const fullParticipants = conv.participants.map((pid) => {
        const matched = this.memUsers.find((u) => u.id === pid);
        if (matched) {
          const { passwordHash: _, ...userWithoutPass } = matched;
          return userWithoutPass;
        }
        return { id: pid, name: "Unknown User", email: "" };
      });
      return {
        ...conv,
        participants: fullParticipants
      };
    }
  }
  static async updateConversationLastMessage(id, text, senderId, createdAt, unlockAt = null) {
    if (this.isConnected) {
      try {
        await DBConversation.findByIdAndUpdate(id, {
          lastMessage: { 
            text, 
            senderId, 
            createdAt: new Date(createdAt),
            unlockAt: unlockAt ? new Date(unlockAt) : null
          }
        });
      } catch (err) {
        console.error("Error updating conversation lastMessage:", err);
      }
    } else {
      const conv = this.memConversations.find((c) => c.id === id);
      if (conv) {
        conv.lastMessage = { text, senderId, createdAt, unlockAt };
      }
    }
  }
  static async updateConversationParticipants(id, participants) {
    if (this.isConnected) {
      try {
        await DBConversation.findByIdAndUpdate(id, {
          participants: participants.map((p) => new mongoose.Types.ObjectId(p))
        });
      } catch (err) {
        console.error("Error updating conversation participants:", err);
      }
    } else {
      const conv = this.memConversations.find((c) => c.id === id);
      if (conv) {
        conv.participants = participants;
      }
    }
  }
  static async updateConversationGroupName(id, groupName) {
    if (this.isConnected) {
      try {
        await DBConversation.findByIdAndUpdate(id, { groupName });
      } catch (err) {
        console.error("Error updating conversation group name:", err);
      }
    } else {
      const conv = this.memConversations.find((c) => c.id === id);
      if (conv) {
        conv.groupName = groupName;
      }
    }
  }
  // --- MESSAGE OPERATIONS ---
  static async createMessage(conversationId, senderId, content, attachments, unlockAt = null) {
    const createdAt = (/* @__PURE__ */ new Date()).toISOString();
    if (this.isConnected) {
      const message = new DBMessage({
        conversationId: new mongoose.Types.ObjectId(conversationId),
        senderId: new mongoose.Types.ObjectId(senderId),
        content,
        attachments: attachments || [],
        reactions: [],
        readBy: [new mongoose.Types.ObjectId(senderId)],
        unlockAt: unlockAt ? new Date(unlockAt) : null
      });
      await message.save();
      await this.updateConversationLastMessage(conversationId, content || (attachments && attachments.length > 0 ? "Attachment" : ""), senderId, createdAt, unlockAt);
      return {
        id: message._id.toString(),
        conversationId,
        senderId,
        content,
        attachments: attachments || [],
        reactions: [],
        readBy: [senderId],
        createdAt,
        unlockAt: unlockAt ? new Date(unlockAt).toISOString() : null
      };
    } else {
      const newMsg = {
        id: `msg-${Date.now()}`,
        conversationId,
        senderId,
        content,
        attachments: attachments || [],
        reactions: [],
        readBy: [senderId],
        createdAt,
        unlockAt: unlockAt ? new Date(unlockAt).toISOString() : null
      };
      this.memMessages.push(newMsg);
      await this.updateConversationLastMessage(conversationId, content || (attachments && attachments.length > 0 ? "Attachment" : ""), senderId, createdAt, unlockAt);
      return newMsg;
    }
  }
  static async getMessageById(id) {
    if (this.isConnected) {
      try {
        const m = await DBMessage.findById(id);
        if (!m) return null;
        return {
          id: m._id.toString(),
          conversationId: m.conversationId.toString(),
          senderId: m.senderId.toString(),
          content: m.content,
          attachments: m.attachments,
          reactions: m.reactions || [],
          readBy: m.readBy.map((r) => r.toString()),
          createdAt: m.createdAt.toISOString(),
          unlockAt: m.unlockAt ? m.unlockAt.toISOString() : null
        };
      } catch {
        return null;
      }
    } else {
      return this.memMessages.find((m) => m.id === id) || null;
    }
  }
  static async toggleMessageReaction(messageId, userId, userName, emoji) {
    if (this.isConnected) {
      try {
        const m = await DBMessage.findById(messageId);
        if (!m) return [];
        let list = m.reactions ? m.reactions.toObject() : [];
        const existingIdx = list.findIndex((r) => r.userId === userId && r.emoji === emoji);
        if (existingIdx > -1) {
          list.splice(existingIdx, 1);
        } else {
          list.push({ emoji, userId, userName });
        }
        m.reactions = list;
        await m.save();
        return list;
      } catch (err) {
        console.error("Error toggling reaction in DB:", err);
        return [];
      }
    } else {
      const m = this.memMessages.find((msg) => msg.id === messageId);
      if (!m) return [];
      if (!m.reactions) m.reactions = [];
      const existingIdx = m.reactions.findIndex((r) => r.userId === userId && r.emoji === emoji);
      if (existingIdx > -1) {
        m.reactions.splice(existingIdx, 1);
      } else {
        m.reactions.push({ emoji, userId, userName });
      }
      return [...m.reactions];
    }
  }
  static sanitizeMessage(message, userId) {
    if (!message) return null;
    const unlockAtStr = message.unlockAt ? (typeof message.unlockAt === 'object' ? message.unlockAt.toISOString() : message.unlockAt) : null;
    if (unlockAtStr && new Date() < new Date(unlockAtStr)) {
      if (String(message.senderId) !== String(userId)) {
        return {
          ...message,
          content: "[Locked Message]",
          attachments: [],
          unlockAt: unlockAtStr,
          isLocked: true
        };
      } else {
        return {
          ...message,
          unlockAt: unlockAtStr,
          isLocked: true
        };
      }
    }
    return {
      ...message,
      unlockAt: unlockAtStr,
      isLocked: false
    };
  }
  static sanitizeConversation(conversation, userId) {
    if (!conversation) return null;
    if (conversation.lastMessage) {
      const lm = conversation.lastMessage;
      const unlockAtStr = lm.unlockAt ? (typeof lm.unlockAt === 'object' ? lm.unlockAt.toISOString() : lm.unlockAt) : null;
      if (unlockAtStr && new Date() < new Date(unlockAtStr)) {
        if (String(lm.senderId) !== String(userId)) {
          conversation.lastMessage = {
            ...lm,
            text: "[Locked Message]",
            unlockAt: unlockAtStr,
            isLocked: true
          };
        } else {
          conversation.lastMessage = {
            ...lm,
            unlockAt: unlockAtStr,
            isLocked: true
          };
        }
      } else {
        conversation.lastMessage = {
          ...lm,
          unlockAt: unlockAtStr,
          isLocked: false
        };
      }
    }
    return conversation;
  }
  // Cursor-based pagination based on createdAt timestamp
  static async getMessages(conversationId, limit = 30, beforeTimestamp) {
    if (this.isConnected) {
      const query = { conversationId: new mongoose.Types.ObjectId(conversationId) };
      if (beforeTimestamp) {
        query.createdAt = { $lt: new Date(beforeTimestamp) };
      }
      const messages = await DBMessage.find(query).sort({ createdAt: -1 }).limit(limit);
      return messages.map((m) => ({
        id: m._id.toString(),
        conversationId: m.conversationId.toString(),
        senderId: m.senderId.toString(),
        content: m.content,
        attachments: m.attachments,
        reactions: m.reactions || [],
        readBy: m.readBy.map((r) => r.toString()),
        createdAt: m.createdAt.toISOString(),
        unlockAt: m.unlockAt ? m.unlockAt.toISOString() : null
      })).reverse();
    } else {
      let filtered = this.memMessages.filter((m) => m.conversationId === conversationId);
      if (beforeTimestamp) {
        const cutTime = new Date(beforeTimestamp).getTime();
        filtered = filtered.filter((m) => new Date(m.createdAt).getTime() < cutTime);
      }
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const page = filtered.slice(0, limit);
      return page.map((m) => ({
        ...m,
        reactions: m.reactions || []
      })).reverse();
    }
  }
  static async markMessagesAsRead(conversationId, userId) {
    if (this.isConnected) {
      try {
        await DBMessage.updateMany(
          { conversationId: new mongoose.Types.ObjectId(conversationId), readBy: { $ne: new mongoose.Types.ObjectId(userId) } },
          { $addToSet: { readBy: new mongoose.Types.ObjectId(userId) } }
        );
        const messages = await DBMessage.find({ conversationId: new mongoose.Types.ObjectId(conversationId) });
        return messages.map((m) => m._id.toString());
      } catch (err) {
        console.error("Error marking messages as read:", err);
        return [];
      }
    } else {
      const updatedIds = [];
      for (const m of this.memMessages) {
        if (m.conversationId === conversationId && !m.readBy.includes(userId)) {
          m.readBy.push(userId);
          updatedIds.push(m.id);
        }
      }
      return updatedIds;
    }
  }
  // --- NOTIFICATION OPERATIONS ---
  static async createNotification(userId, type, payload) {
    const createdAt = (/* @__PURE__ */ new Date()).toISOString();
    if (this.isConnected) {
      const notif = new DBNotification({
        userId: new mongoose.Types.ObjectId(userId),
        type,
        payload,
        isRead: false
      });
      await notif.save();
      return notif.toJSON();
    } else {
      const newNotif = {
        id: `notif-${Date.now()}`,
        userId,
        type,
        payload,
        isRead: false,
        createdAt
      };
      this.memNotifications.push(newNotif);
      return newNotif;
    }
  }
  static async getNotifications(userId) {
    if (this.isConnected) {
      const notifications = await DBNotification.find({ userId: new mongoose.Types.ObjectId(userId) }).sort({ createdAt: -1 });
      return notifications.map((n) => n.toJSON());
    } else {
      return this.memNotifications.filter((n) => n.userId === userId).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }
  static async markNotificationsAsRead(userId) {
    if (this.isConnected) {
      await DBNotification.updateMany({ userId: new mongoose.Types.ObjectId(userId) }, { isRead: true });
    } else {
      for (const n of this.memNotifications) {
        if (n.userId === userId) {
          n.isRead = true;
        }
      }
    }
  }
}
export {
  DbService
};
