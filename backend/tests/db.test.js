import { describe, it, expect, beforeAll } from "vitest";
import bcrypt from "bcryptjs";
import { DbService } from "../services/db.service.js";

describe("Database Service & Persistence Tests", () => {
  let user;
  let otherUser;
  let conversation;
  let msg1;
  let msg2;

  beforeAll(async () => {
    // Force in-memory database to keep tests clean and fast
    await DbService.connect();
  });

  it("should create user and store email and name accurately", async () => {
    const testEmail = `tester-${Date.now()}@example.com`;
    user = await DbService.createUser("Test User", testEmail, "password123");
    expect(user).toBeDefined();
    expect(user.name).toBe("Test User");
    expect(user.email).toBe(testEmail);
  });

  it("should retrieve stored user and verify bcrypt password hash", async () => {
    const loggedInUser = await DbService.findUserByEmail(user.email);
    expect(loggedInUser).toBeDefined();

    const isMatch = await bcrypt.compare("password123", loggedInUser.passwordHash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await bcrypt.compare("wrongpassword", loggedInUser.passwordHash);
    expect(isWrongMatch).toBe(false);
  });

  it("should successfully create a direct conversation with participants", async () => {
    otherUser = await DbService.createUser("Alice", `alice-${Date.now()}@example.com`, "password123");
    conversation = await DbService.createConversation("direct", [user.id, otherUser.id]);

    expect(conversation).toBeDefined();
    expect(conversation.type).toBe("direct");
    const hasSelf =
      conversation.participants.includes(user.id) ||
      conversation.participants.some((p) => p.id === user.id);
    expect(hasSelf).toBe(true);
  });

  it("should persist messages and preserve sender identity", async () => {
    msg1 = await DbService.createMessage(conversation.id, user.id, "Hello Alice!");
    expect(msg1).toBeDefined();
    expect(msg1.content).toBe("Hello Alice!");
    expect(msg1.senderId).toBe(user.id);

    // Slight delay before second message for sorting test
    await new Promise((resolve) => setTimeout(resolve, 20));
    msg2 = await DbService.createMessage(conversation.id, otherUser.id, "Hi Tester!");
    expect(msg2).toBeDefined();
  });

  it("should retrieve messages in chronological order", async () => {
    const fetchedMessages = await DbService.getMessages(conversation.id, 10);
    expect(fetchedMessages.length).toBe(2);
    expect(fetchedMessages[0].content).toBe("Hello Alice!");
    expect(fetchedMessages[1].content).toBe("Hi Tester!");
  });

  it("should support cursor-based pagination with before anchor", async () => {
    const paginated = await DbService.getMessages(conversation.id, 1, msg2.createdAt);
    expect(paginated.length).toBe(1);
    expect(paginated[0].id).toBe(msg1.id);
  });

  it("should accurately track read receipts across participants", async () => {
    const fetchedMessages = await DbService.getMessages(conversation.id, 10);
    const unreadBefore = fetchedMessages.filter((m) => !m.readBy.includes(otherUser.id));
    expect(unreadBefore.length).toBeGreaterThan(0);

    await DbService.markMessagesAsRead(conversation.id, otherUser.id);
    const updatedMessages = await DbService.getMessages(conversation.id, 10);
    const unreadAfter = updatedMessages.filter((m) => !m.readBy.includes(otherUser.id));
    expect(unreadAfter.length).toBe(0);
  });
});
