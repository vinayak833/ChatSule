import dotenv from "dotenv";
dotenv.config();

import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { DbService } from "./backend/services/db.service.js";
import { createApp } from "./backend/app.js";
import { errorMiddleware } from "./backend/middleware/error.middleware.js";
import { initSocketServer } from "./backend/sockets/index.js";

async function startServer() {
  const app = createApp();
  const server = http.createServer(app);
  const PORT = process.env.PORT || 3000;

  await DbService.connect();

  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    console.log("🚀 Starting Vite in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    console.log("📦 Serving production static bundle...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.use(errorMiddleware);
  initSocketServer(server);

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`🌍 Server running on http://0.0.0.0:${PORT}`);
    console.log(`🔧 Mode: ${isProduction ? "production" : "development"}`);
  });
}

startServer().catch((err) => {
  console.error("💥 Failed to start server:", err);
});
