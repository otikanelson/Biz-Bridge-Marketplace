// Builds the Express app. Kept separate from server.js so tests can create the app
// without opening a port or a real database connection.
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

import authRoutes from "./routes/authRoutes.js";
import metaRoutes from "./routes/metaRoutes.js";
import demoInboxRoutes from "./routes/demoInboxRoutes.js";
import internalRoutes from "./routes/internalRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import serviceRequestRoutes from "./routes/serviceRequestRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import favouriteRoutes from "./routes/favouriteRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import { connectDB } from "./config/db.js";
import { mailProvider } from "./config/features.js";
import { errorResponder } from "./utils/http.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_ORIGINS = [
  "https://bizzbridge.vercel.app",
  "https://biz-bridge-marketplace.vercel.app",
];
const allowedOrigins = () =>
  [
    ...DEFAULT_ORIGINS,
    process.env.FRONTEND_URL,
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
  ]
    .map((o) => o && o.trim().replace(/\/$/, ""))
    .filter(Boolean);

function corsOrigin(origin, callback) {
  if (!origin) return callback(null, true); // curl, server-to-server
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  // Production and Vercel preview deployments of the frontend (bizzbridge*.vercel.app, biz-bridge-marketplace*.vercel.app).
  const isVercelFrontend =
    /^https:\/\/(bizzbridge|biz-bridge-marketplace)[\w-]*\.vercel\.app$/.test(
      origin,
    );
  if (isLocal || isVercelFrontend || allowedOrigins().includes(origin))
    return callback(null, true);
  // Don't throw: an error here turns into a 500 with no CORS headers, which hides the real cause.
  // Answering without CORS headers lets the browser report a plain CORS block instead.
  console.warn(
    `[CORS] Blocked origin ${origin}. Add it to FRONTEND_URL or ALLOWED_ORIGINS.`,
  );
  callback(null, false);
}

export function createApp({ connect = true } = {}) {
  if (!process.env.JWT_SECRET) {
    throw new Error(
      "JWT_SECRET is not set. Add it to backend/.env (see .env.example).",
    );
  }

  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  if (connect) {
    app.use(async (req, res, next) => {
      try {
        await connectDB();
        next();
      } catch (err) {
        console.error("[DB] Connection failed:", err.message);
        res
          .status(503)
          .json({
            success: false,
            message: "Database unavailable, please try again shortly",
          });
      }
    });
  }

  app.use("/uploads", express.static(path.join(here, "..", "uploads")));

  app.get("/", (req, res) =>
    res.json({ name: "bizzbridge API", status: "ok", docs: "/api/health" }),
  );
  app.get("/api/health", (req, res) =>
    res.json({
      success: true,
      name: "bizzbridge API",
      database:
        mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    }),
  );

  app.use("/api/auth", authRoutes);
  app.use("/api/meta", metaRoutes);
  if (mailProvider() === "demo") app.use("/api/demo-inbox", demoInboxRoutes);
  if (process.env.CRON_SECRET) app.use("/api/internal", internalRoutes);
  app.use("/api/services", serviceRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/service-requests", serviceRequestRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/dashboard", dashboardRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/favourites", favouriteRoutes);
  app.use("/api/messages", messageRoutes);
  app.use("/api/reports", reportRoutes);

  app.use((req, res) =>
    res
      .status(404)
      .json({
        success: false,
        message: `Route ${req.method} ${req.originalUrl} not found`,
      }),
  );
  app.use(errorResponder);
  return app;
}
