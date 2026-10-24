import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "path";
import fs from "fs";
import { DbService } from "./services/db.service.js";
import apiRouter from "./routes/api.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

export function createApp() {
  const app = express();

  // Ensure uploads directory exists
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const clientOrigin = process.env.CLIENT_URL
    ? (process.env.CLIENT_URL.includes(",")
        ? process.env.CLIENT_URL.split(",").map((o) => o.trim())
        : process.env.CLIENT_URL)
    : (process.env.NODE_ENV === "production" ? false : "*");

  // Security headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          connectSrc: ["'self'", "ws:", "wss:", "http:", "https:"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "https://images.unsplash.com",
            "https://api.dicebear.com",
            "https://images.avataranimals.com",
            "https://avataranimals.com"
          ],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", "data:"]
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  app.use(
    cors({
      origin: clientOrigin,
      credentials: true
    })
  );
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

  // Mount error middleware for JSON error responses
  app.use(errorMiddleware);

  return app;
}

export default createApp;
