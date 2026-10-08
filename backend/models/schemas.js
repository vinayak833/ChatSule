import mongoose from "mongoose";
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  avatar: { type: String, default: "" },
  bio: { type: String, default: "" },
  status: { type: String, enum: ["online", "offline"], default: "offline" },
  lastSeen: { type: Date, default: Date.now },
  preferences: {
    theme: { type: String, enum: ["light", "dark", "system"], default: "system" },
    accentColor: { type: String, default: null },
    fontSize: { type: String, enum: ["small", "medium", "large"], default: "medium" },
    readReceiptsEnabled: { type: Boolean, default: true },
    lastSeenVisibility: { type: String, enum: ["everyone", "contacts", "nobody"], default: "everyone" },
    notificationsEnabled: { type: Boolean, default: true },
    notificationPreviewEnabled: { type: Boolean, default: true },
    soundEnabled: { type: Boolean, default: true },
    autoDownloadMedia: { type: Boolean, default: true },
    mutedConversations: [{
      conversation: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation" },
      mutedUntil: { type: Date }
    }]
  },
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecret: { type: String, default: "" },
  backupCodes: [{ type: String }],
  isActive: { type: Boolean, default: true },
  pendingEmail: { type: String, default: "" },
  emailVerificationToken: { type: String, default: "" },
  emailVerificationTokenExpires: { type: Date }
}, { timestamps: true });
UserSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    delete ret.twoFactorSecret;
    delete ret.backupCodes;
    return ret;
  }
});
const SessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  deviceInfo: { type: String, required: true },
  ipAddress: { type: String, required: true },
  refreshTokenId: { type: String, required: true, unique: true },
  lastActiveAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });
SessionSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});
const ConversationSchema = new mongoose.Schema({
  type: { type: String, enum: ["direct", "group"], required: true },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  groupName: { type: String, default: "" },
  groupAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  status: { type: String, enum: ["pending", "accepted"], default: "accepted" },
  requestSenderId: { type: String, default: "" },
  lastMessage: {
    text: { type: String, default: "" },
    senderId: { type: String, default: "" },
    createdAt: { type: Date, default: Date.now },
    unlockAt: { type: Date, default: null }
  }
}, { timestamps: true });
ConversationSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});
const MessageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  content: { type: String, required: true },
  attachments: [{
    name: { type: String, required: true },
    url: { type: String, required: true },
    type: { type: String, enum: ["image", "file"], required: true }
  }],
  reactions: [{
    emoji: { type: String, required: true },
    userId: { type: String, required: true },
    userName: { type: String, required: true }
  }],
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  unlockAt: { type: Date, default: null }
}, { timestamps: true });
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});
const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["message", "system"], default: "message" },
  payload: {
    messageId: { type: String },
    conversationId: { type: String },
    senderName: { type: String },
    text: { type: String, required: true }
  },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });
NotificationSchema.set("toJSON", {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});
const DBUser = mongoose.models.User || mongoose.model("User", UserSchema);
const DBConversation = mongoose.models.Conversation || mongoose.model("Conversation", ConversationSchema);
const DBMessage = mongoose.models.Message || mongoose.model("Message", MessageSchema);
const DBNotification = mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);
const DBSession = mongoose.models.Session || mongoose.model("Session", SessionSchema);
export {
  DBConversation,
  DBMessage,
  DBNotification,
  DBSession,
  DBUser
};
