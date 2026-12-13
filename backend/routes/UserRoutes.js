// routes/UserRoutes.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings } = require("../utils/settings");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ====================
// REGISTER (students only; instructors and admins are created by an admin)
// ====================
router.post("/register", async (req, res) => {
  try {
    const settings = await getSettings();
    if (settings.maintenanceMode) {
      return res.status(503).json({ error: settings.maintenanceMessage, maintenance: true });
    }
    if (!settings.allowRegistration) {
      return res.status(403).json({ error: "Registration is currently closed. Please contact the centre." });
    }

    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role: "student" });

    res.json({ message: "User registered successfully" });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: "Email already registered" });
    console.error("❌ Registration error:", err.message);
    res.status(500).json({ error: "Registration failed" });
  }
});

// ====================
// LOGIN
// ====================
router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const user = await User.findOne({ email });
    const isMatch = user && (await bcrypt.compare(password, user.password));
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    const settings = await getSettings();
    if (settings.maintenanceMode && user.role !== "admin") {
      return res.status(503).json({ error: settings.maintenanceMessage, maintenance: true });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: !!user.mustChangePassword,
      },
    });
  } catch (err) {
    console.error("❌ Login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// ====================
// DASHBOARD
// ====================
router.get("/dashboard", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ message: `Welcome to your dashboard, ${user.name}!`, user });
  } catch (err) {
    console.error("❌ Dashboard error:", err.message);
    res.status(500).json({ error: "Dashboard fetch failed" });
  }
});

// ====================
// UPDATE PROFILE (name only)
// ====================
router.put("/update-profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const name = String(req.body.name || "").trim();
    if (!name) return res.status(400).json({ message: "Name cannot be empty" });

    user.name = name;
    await user.save();

    const { password: _pw, ...safeUser } = user.toObject();
    res.json({ message: "Profile updated", user: safeUser });
  } catch (err) {
    console.error("❌ Update profile error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ====================
// CHANGE PASSWORD (needs the current password)
// ====================
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Both passwords are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    await user.save();

    res.json({ message: "Password changed" });
  } catch (err) {
    console.error("❌ Change password error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;