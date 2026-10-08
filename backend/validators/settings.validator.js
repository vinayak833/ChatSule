import { z } from "zod";

const profileSchema = z.object({
  name: z.string().min(1, "Name cannot be empty").optional().nullable(),
  avatar: z.string().optional().nullable(),
  bio: z.string().max(250, "Bio must be under 250 characters").optional().nullable()
});

const emailChangeSchema = z.object({
  newEmail: z.string().email("Invalid email address")
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters long").refine((val) => /[0-9]/.test(val), "Password must contain at least one number").refine((val) => /[^A-Za-z0-9]/.test(val), "Password must contain at least one special character")
});

const notificationsSchema = z.object({
  notificationsEnabled: z.boolean().optional().nullable(),
  notificationPreviewEnabled: z.boolean().optional().nullable(),
  soundEnabled: z.boolean().optional().nullable()
});

const muteSchema = z.object({
  conversationId: z.string(),
  duration: z.enum(["1hr", "8hr", "until-on", "unmute"])
});

const privacySchema = z.object({
  readReceiptsEnabled: z.boolean().optional().nullable(),
  lastSeenVisibility: z.enum(["everyone", "contacts", "nobody"]).optional().nullable()
});

const blockActionSchema = z.object({
  userId: z.string()
});

const appearanceSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional().nullable(),
  accentColor: z.string().nullable().optional(),
  fontSize: z.enum(["small", "medium", "large"]).optional().nullable()
});

const dataSchema = z.object({
  autoDownloadMedia: z.boolean().optional().nullable()
});
export {
  appearanceSchema,
  blockActionSchema,
  dataSchema,
  emailChangeSchema,
  muteSchema,
  notificationsSchema,
  passwordSchema,
  privacySchema,
  profileSchema
};
