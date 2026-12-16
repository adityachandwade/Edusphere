// routes/UserRoutes.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings } = require("../utils/settings");
const { CLASSES, USERNAME_RE, normalizeUsername,duplicateField } = require("../utils/accounts");
const crypto = require("crypto");
const AdminLog = require("../models/AdminLog");

const USERNAME_HELP = "Use 3 to 20 letters, numbers, dots or underscores";

// ---- is this username free? (used live on the sign-up form) ----
router.get("/username-available", async (req, res) => {
  const username = normalizeUsername(req.query.u);
  if (!USERNAME_RE.test(username)) {
    return res.json({ valid: false, available: false, message: USERNAME_HELP });
  }
  try {
    const taken = await User.exists({ username });
    res.json({ valid: true, available: !taken, message: taken ? "That username is taken" : "Available" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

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
    const username = normalizeUsername(req.body.username);
    const password = String(req.body.password || "");
    const studentClass = String(req.body.studentClass || "");

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ error: "Please enter your full name" });
    }
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ error: USERNAME_HELP });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    if (!CLASSES.includes(studentClass)) {
      return res.status(400).json({ error: "Please choose your class" });
    }
    if (await User.exists({ username })) {
      return res.status(400).json({ error: "That username is taken" });
    }

    await User.create({
      name,
      username,
      password: await bcrypt.hash(password, 10),
      role: "student",
      studentClass,
    });

    res.json({ message: "User registered successfully" });
  } catch (err) {
    if (err.code === 11000) {
      if (duplicateField(err) === "username") return res.status(400).json({ error: "That username is taken" });
      console.error("❌ Duplicate key while registering:", err.message);
      return res.status(500).json({ error: "Couldn't create the account. Please try again." });
    }
    console.error("❌ Registration error:", err.message);
    res.status(500).json({ error: "Registration failed" });
  }
});

// ====================
// LOGIN (username for students/instructors, email for admins)
// ====================
router.post("/login", async (req, res) => {
  try {
    const identifier = String(req.body.identifier ?? req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!identifier || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const user = await User.findOne(identifier.includes("@") ? { email: identifier } : { username: identifier }).select("+recoveryHashes");
    const isMatch = user && (await bcrypt.compare(password, user.password));
    if (!isMatch) return res.status(400).json({ error: "Wrong username or password" });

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
        username: user.username,
        email: user.email,
        role: user.role,
        studentClass: user.studentClass,
        isSuperAdmin: !!user.isSuperAdmin,
        mustChangePassword: !!user.mustChangePassword,
        recoveryCodesLeft: user.role === "admin" ? (user.recoveryHashes || []).length : undefined,
      },
    });
  } catch (err) {
    console.error("❌ Login error:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// ====================
// MY DETAILS
// ====================
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("name username username email studentClass role studentClass isSuperAdmin mustChangePassword createdAt")
      .lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/dashboard", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ message: `Welcome to your dashboard, ${user.name}!`, user });
  } catch (err) {
    res.status(500).json({ error: "Dashboard fetch failed" });
  }
});

// ====================
// UPDATE PROFILE (name, and class for students)
// ====================
router.put("/update-profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (req.body.name !== undefined) {
      if (user.role !== "student") {
        return res.status(400).json({ message: "Only students have a class" });
      }
      const next = String(req.body.studentClass);
      // an unchanged (older) value is always fine; a new value must be one of the current classes
      if (next !== user.studentClass && !CLASSES.includes(next)) {
        return res.status(400).json({ message: "Please choose a valid class" });
      }
      user.studentClass = next;
    }
    if (req.body.studentClass !== undefined) {
      if (user.role !== "student") {
        return res.status(400).json({ message: "Only students have a class" });
      }
      if (!CLASSES.includes(req.body.studentClass)) {
        return res.status(400).json({ message: "Please choose a valid class" });
      }
      user.studentClass = req.body.studentClass;
    }

    await user.save();
    res.json({
      message: "Profile updated",
      user: {
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        studentClass: user.studentClass,
      },
    });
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

// ====================
// ADMIN RECOVERY CODES
// ====================
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no look-alike characters
const makeCode = () => {
  const chars = Array.from(crypto.randomBytes(10), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `${chars.slice(0, 5)}-${chars.slice(5)}`;
};
const normalizeCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const DUMMY_HASH = bcrypt.hashSync("not-a-real-code", 10);

// how many codes an admin has left
router.get("/recovery-status", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ message: "Only admins have recovery codes" });
    const me = await User.findById(req.user.id).select("+recoveryHashes");
    res.json({ left: (me?.recoveryHashes || []).length });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// create a fresh set of 8 codes (replaces any older ones)
router.post("/recovery-codes", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ message: "Only admins have recovery codes" });
    const me = await User.findById(req.user.id).select("+recoveryHashes");
    if (!me) return res.status(404).json({ message: "User not found" });
    if (!(await bcrypt.compare(String(req.body.password || ""), me.password))) {
      return res.status(403).json({ message: "Your password is incorrect" });
    }

    const codes = Array.from({ length: 8 }, makeCode);
    me.recoveryHashes = await Promise.all(codes.map((c) => bcrypt.hash(normalizeCode(c), 10)));
    await me.save();

    res.json({ codes });
  } catch (err) {
    console.error("❌ Recovery codes error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// forgot password: email + one recovery code + new password (no login needed)
router.post("/recover-admin-password", async (req, res) => {
  const fail = () => res.status(400).json({ error: "That email or recovery code isn't right." });
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const code = normalizeCode(req.body.code);
    const newPassword = String(req.body.newPassword || "");

    if (!email || code.length !== 10) return fail();
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters" });
    }

    const user = await User.findOne({ email, role: "admin" }).select("+recoveryHashes");
    const hashes = user?.recoveryHashes || [];

    let matched = -1;
    if (hashes.length === 0) await bcrypt.compare(code, DUMMY_HASH); // keeps the timing similar
    for (let i = 0; i < hashes.length; i++) {
      if (await bcrypt.compare(code, hashes[i])) {
        matched = i;
        break;
      }
    }
    if (!user || matched < 0) return fail();

    user.recoveryHashes = hashes.filter((_, i) => i !== matched); // each code works once
    user.password = await bcrypt.hash(newPassword, 10);
    user.mustChangePassword = false;
    user.passwordChangedAt = new Date(); // signs out any old sessions
    await user.save();
    authMiddleware.clearAuthCache(user._id);

    AdminLog.create({
      adminId: user._id,
      action: "Reset their own password with a recovery code",
      target: user.email,
    }).catch(() => {});

    res.json({ message: "Password updated. You can log in now.", codesLeft: user.recoveryHashes.length });
  } catch (err) {
    console.error("❌ Admin recovery error:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

module.exports = router;