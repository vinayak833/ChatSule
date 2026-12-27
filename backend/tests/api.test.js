import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";
import { DbService } from "../services/db.service.js";

describe("API Integration Endpoints Tests", () => {
  let app;
  let testUserToken;
  let testUserId;
  let peerUserToken;
  let peerUserId;
  let conversationId;

  const testEmail = `apitest-${Date.now()}@example.com`;
  const peerEmail = `peer-${Date.now()}@example.com`;

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret-key-32-characters-min!!";
    await DbService.connect();
    app = createApp();
  });

  it("GET /api/health should return ok status and database type", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body).toHaveProperty("database");
  });

  it("POST /api/auth/register should create a new user profile and return a token", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "API Tester",
        email: testEmail,
        password: "Password123!"
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user.email).toBe(testEmail);
    testUserToken = res.body.token;
    testUserId = res.body.user.id;

    // Register a second peer user
    const peerRes = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Peer Tester",
        email: peerEmail,
        password: "Password123!"
      });
    expect(peerRes.status).toBe(201);
    peerUserToken = peerRes.body.token;
    peerUserId = peerRes.body.user.id;
  });

  it("POST /api/auth/login should authenticate user and issue token", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: "Password123!"
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(testEmail);
  });

  it("POST /api/auth/login should reject invalid credentials with 401", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: "WrongPassword999!"
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/auth/me should return authenticated user profile", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${testUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.id).toBe(testUserId);
  });

  it("POST /api/conversations should create a new conversation", async () => {
    const res = await request(app)
      .post("/api/conversations")
      .set("Authorization", `Bearer ${testUserToken}`)
      .send({
        type: "direct",
        participants: [peerUserId]
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.conversation).toBeDefined();
    conversationId = res.body.conversation.id;
  });

  it("GET /api/conversations should list active user conversations", async () => {
    const res = await request(app)
      .get("/api/conversations")
      .set("Authorization", `Bearer ${testUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.conversations)).toBe(true);
    expect(res.body.conversations.some((c) => c.id === conversationId)).toBe(true);
  });

  it("GET /api/messages/:conversationId should retrieve conversation messages", async () => {
    // Add a message via DbService directly to test retrieval endpoint
    await DbService.createMessage(conversationId, testUserId, "Hello integration test!");

    const res = await request(app)
      .get(`/api/messages/${conversationId}`)
      .set("Authorization", `Bearer ${testUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.messages)).toBe(true);
    expect(res.body.messages.some((m) => m.content === "Hello integration test!")).toBe(true);
  });

  it("GET /api/call/ice-servers should return STUN/ICE server configuration for authenticated users", async () => {
    const res = await request(app)
      .get("/api/call/ice-servers")
      .set("Authorization", `Bearer ${testUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.iceServers)).toBe(true);
    expect(res.body.iceServers.length).toBeGreaterThan(0);
  });
});
