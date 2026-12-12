// index.js
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();
const cors = require("cors");
const morgan = require("morgan");
const fs = require("fs");
const path = require("path");

const adminRoutes = require("./routes/adminRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const userRoutes = require("./routes/UserRoutes");
const courseRoutes = require("./routes/CourseRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const authMiddleware = require("./middleware/authMiddleware");

const app = express();

// ✅ Ensure required upload directories exist
const uploadBase = path.join(__dirname, "uploads");
const thumbnailDir = path.join(uploadBase, "thumbnails");

if (!fs.existsSync(uploadBase)) {
  fs.mkdirSync(uploadBase);
  console.log("📁 Created uploads/ folder");
}

if (!fs.existsSync(thumbnailDir)) {
  fs.mkdirSync(thumbnailDir);
  console.log("📁 Created uploads/thumbnails/ folder");
}

// ✅ Global Middlewares
app.use(morgan("dev"));

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.options("*", cors()); // Handle preflight requests
app.use(express.json());
app.disable("etag");

// ✅ Static file serving (for course thumbnails / files)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ Routes
app.use("/api/users", userRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/submissions", submissionRoutes);

app.get("/api/dashboard", authMiddleware, (req, res) => {
  res.json({ message: `Welcome to the dashboard, user ${req.user.id}!` });
});

// ✅ MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));