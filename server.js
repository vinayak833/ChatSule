import express from "express";
import http from "http";
import cors from "cors";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { DbService } from "./backend/services/db.service.js";
import apiRouter from "./backend/routes/api.js";
import { errorMiddleware } from "./backend/middleware/error.middleware.js";
import { initSocketServer } from "./backend/sockets/index.js";

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3e3;

  // Ensure uploads directory exists
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  await DbService.connect();
  app.use(cors());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Serve uploaded files statically
  app.use("/uploads", express.static(uploadsDir));

  app.use("/api", apiRouter);
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      database: DbService.isMongooseConnected() ? "mongodb" : "in-memory-demo"
    });
  });
  app.use(errorMiddleware);
  if (true) {
    console.log("\u{1F680} Starting Vite in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("\u{1F4E6} Serving production static bundle...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  initSocketServer(server);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`\u{1F30D} Server running on http://0.0.0.0:${PORT}`);
    console.log(`\u{1F527} Mode: ${"development"}`);
  });
}
startServer().catch((err) => {
  console.error("\u{1F4A5} Failed to start server:", err);
});
