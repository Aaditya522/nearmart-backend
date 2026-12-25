import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import session from "express-session";
import MongoStore from "connect-mongo";
import cors from "cors";
import mongoose from "mongoose";

// Routes
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import retailerRoutes from "./routes/retailerRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";

const app = express();

/* ---------------- ENVIRONMENT CONFIG ---------------- */
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || "development";
const isProd = NODE_ENV === "production";
const MONGO_URI = process.env.MONGO_URI;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!MONGO_URI) {
  console.error("Missing required environment variable: MONGO_URI");
  process.exit(1);
}

if (!SESSION_SECRET) {
  console.error("Missing required environment variable: SESSION_SECRET");
  process.exit(1);
}

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, "");

const envOrigins = [
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : []),
  ...(process.env.CLIENT_URLS ? process.env.CLIENT_URLS.split(",") : []),
]
  .map(normalizeOrigin)
  .filter(Boolean);

const defaultDevOrigins = isProd ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"];
const allowedOrigins = [...new Set([...envOrigins, ...defaultDevOrigins])];

// Scoped preview origin matching for this Vercel project only (opt-in via env)
const allowProjectPreviews = process.env.ALLOW_VERCEL_PREVIEWS === "true";
const VERCEL_PREVIEW_REGEX =
  /^https:\/\/nearmart-frontend-[a-z0-9-]+-aaditya-bansals-projects-7fa0391f\.vercel\.app$/;

const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser / same-origin / health-check requests with no Origin header
    if (!origin) return callback(null, true);

    const cleanOrigin = normalizeOrigin(origin);
    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }

    if (allowProjectPreviews && VERCEL_PREVIEW_REGEX.test(cleanOrigin)) {
      return callback(null, true);
    }

    console.warn(`CORS blocked origin: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "Accept", "Origin", "X-Requested-With"],
  optionsSuccessStatus: 204,
};

/* REQUIRED FOR RENDER (Allows secure cookies behind reverse proxy) */
if (isProd) {
  app.set("trust proxy", 1);
}

/* ---------------- CORS (MUST RUN BEFORE ROUTES) ---------------- */
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

/* ---------------- BASIC MIDDLEWARE ---------------- */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ---------------- SESSION SETUP ---------------- */
const SESSION_HOURS = 8;
const cookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  path: "/",
};

app.locals.cookieOptions = cookieOptions;

app.use(
  session({
    name: "nearmart.sid",
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    proxy: isProd,
    store: MongoStore.create({
      mongoUrl: MONGO_URI,
      collectionName: "sessions",
      ttl: 60 * 60 * SESSION_HOURS,
    }),
    cookie: {
      ...cookieOptions,
      maxAge: 1000 * 60 * 60 * SESSION_HOURS,
    },
  })
);

/* ---------------- STATIC FILES ---------------- */
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/* ---------------- HEALTH CHECK ---------------- */
app.get("/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "degraded",
    database: dbConnected ? "connected" : "disconnected",
    environment: NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

/* ---------------- ROUTES ---------------- */
// Prevent browsers/proxies from caching session-scoped API responses
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.use("/", authRoutes);
app.use("/", productRoutes);
app.use("/", cartRoutes);
app.use("/", orderRoutes);
app.use("/", adminRoutes);
app.use("/", retailerRoutes);

/* ---------------- 404 & ERROR HANDLERS ---------------- */
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, _next) => {
  console.error("Unhandled server error:", err);

  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }

  if (err.message === "Only image files allowed") {
    return res.status(400).json({ message: err.message });
  }

  return res.status(500).json({
    message: isProd ? "Internal server error" : err.message || "Internal server error",
  });
});

/* ---------------- START SERVER ---------------- */
const startServer = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected successfully");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT} (${NODE_ENV})`);
      console.log(`CORS allowed origins: ${allowedOrigins.join(", ") || "(none configured)"}`);
      console.log(`Vercel preview origins allowed: ${allowProjectPreviews}`);
    });
  } catch (err) {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  }
};

startServer();
