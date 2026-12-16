// index.js
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config(); require("./utils/checkEnv")();
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const fs = require("fs");
const path = require("path");

const userRoutes = require("./routes/UserRoutes");
const courseRoutes = require("./routes/CourseRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const quizRoutes = require("./routes/quizRoutes");
const performanceRoutes = require("./routes/performanceRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const maintenanceGuard = require("./middleware/maintenanceGuard");
const ensureSuperAdmin = require("./utils/ensureSuperAdmin");
const fixUserIndexes = require("./utils/fixUserIndexes");
const materialRoutes = require("./routes/materialRoutes");
const backupRoutes = require("./routes/backupRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");

const app = express();
app.set("trust proxy", 1); // hosting platforms sit behind a proxy

// Upload folders
fs.mkdirSync(path.join(__dirname, "uploads", "thumbnails"), { recursive: true });
fs.mkdirSync(path.join(__dirname, "uploads", "quiz-images"), { recursive: true });

// Security + logging
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // allow images on the frontend
app.use(morgan("dev"));

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" })); // a 100-question quiz is bigger than the default limit
app.disable("etag");

// Only FAILED logins count towards the limits
const tooMany = { error: "Too many failed attempts. Please wait a few minutes and try again." };
app.use(
  "/api/users/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100, // per network
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: tooMany,
  })
);
app.use(
  "/api/users/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10, // per account
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String(req.body?.identifier || req.body?.email || "").toLowerCase(),
    standardHeaders: true,
    legacyHeaders: false,
    message: tooMany,
  })
);
app.use(
  "/api/users/register",
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many sign-ups from this network. Try again later." },
  })
);

app.use(
  "/api/users/recover-admin-password",
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 20,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait an hour and try again." },
  })
);
app.use(
  "/api/users/recover-admin-password",
  rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 8,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => String(req.body?.email || "").toLowerCase(),
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many attempts for this account. Please wait an hour." },
  })
);

app.use(
  "/api/users/username-available",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many checks. Try again in a few minutes." },
  })
);

// Static files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => res.json({ ok: true }));

// Maintenance switch (admins bypass it)
app.use("/api", maintenanceGuard);

app.use("/api/backup", backupRoutes);
// Routes
app.use("/api/users", userRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/leaderboard", leaderboardRoutes);

// MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ MongoDB connected");
    await fixUserIndexes();
    await ensureSuperAdmin();
  })
  .catch((err) => console.error("❌ MongoDB connection error:", err));

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));