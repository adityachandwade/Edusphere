// routes/adminRoutes.js
const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const router = express.Router();

const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Submission = require("../models/Submission");
const QuizResult = require("../models/QuizResult");
const AdminLog = require("../models/AdminLog");
const authMiddleware = require("../middleware/authMiddleware");
const { CLASSES, USERNAME_RE, EMAIL_RE, normalizeUsername, duplicateField } = require("../utils/accounts");

router.param("id", (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(404).json({ message: "User not found" })
);

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Unauthorized" });
  next();
};

const isSuper = async (id) => !!(await User.exists({ _id: id, role: "admin", isSuperAdmin: true }));

const logAdmin = (adminId, action, target) =>
  AdminLog.create({ adminId, action, target }).catch((err) =>
    console.error("Admin log failed:", err.message)
  );

const generateTempPassword = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // no look-alike characters
  return Array.from(crypto.randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
};

const failedChecks = new Map(); // admin id -> { count, resetAt }

const verifyAdminPassword = async (adminId, password) => {
  const now = Date.now();
  const entry = failedChecks.get(adminId);
  if (entry && entry.resetAt > now && entry.count >= 5) return "locked";

  const me = await User.findById(adminId).select("password");
  const ok =
    !!me && typeof password === "string" && password.length > 0 && (await bcrypt.compare(password, me.password));

  if (!ok) {
    const cur = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + 15 * 60 * 1000 };
    cur.count += 1;
    failedChecks.set(adminId, cur);
    return "wrong";
  }
  failedChecks.delete(adminId);
  return "ok";
};

// answers the request itself and returns false when the password isn't accepted
const passwordGate = async (req, res) => {
  const result = await verifyAdminPassword(String(req.user.id), req.body?.password);
  if (result === "ok") return true;
  if (result === "locked") {
    res.status(429).json({ message: "Too many wrong passwords. Try again in a few minutes." });
  } else {
    res.status(403).json({ message: "Your password is incorrect." });
  }
  return false;
};

const serverError = (res, err) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
};

// --- GET all users ---
router.get("/users", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password").lean();
    res.json(users);
  } catch (err) {
    serverError(res, err);
  }
});

// --- CREATE a user ---
router.post("/users", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const role = String(req.body.role || "");
    const password = String(req.body.password || "");

    if (!["student", "instructor", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    if (role === "admin" && !(await isSuper(req.user.id))) {
      return res.status(403).json({ message: "Only the super admin can create admins" });
    }
    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ message: "Enter the person's full name" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    // accounts made by an admin ask the person to choose their own password at first login
    const doc = { name, role, password: await bcrypt.hash(password, 10), mustChangePassword: true };

    if (role === "admin") {
      const email = String(req.body.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Admins need a valid email address" });
      if (await User.exists({ email })) return res.status(400).json({ message: "That email is already in use" });
      doc.email = email;
    } else {
      const username = normalizeUsername(req.body.username);
      if (!USERNAME_RE.test(username)) {
        return res.status(400).json({ message: "Username: 3 to 20 letters, numbers, dots or underscores" });
      }
      if (await User.exists({ username })) return res.status(400).json({ message: "That username is taken" });
      doc.username = username;

      if (role === "student") {
        const sc = String(req.body.studentClass || "");
        if (sc && !CLASSES.includes(sc)) return res.status(400).json({ message: "Invalid class" });
        doc.studentClass = sc;
      }
    }

    const created = await User.create(doc);
    logAdmin(req.user.id, `Created ${role} account`, created.username || created.email);

    const { password: _pw, ...safe } = created.toObject();
    res.status(201).json(safe);
  } catch (err) {
    if (err.code === 11000) {
      const field = duplicateField(err);
      if (field === "username") return res.status(400).json({ message: "That username is taken" });
      if (field === "email") return res.status(400).json({ message: "That email is already in use" });
      console.error("Duplicate key while creating a user:", err.message);
      return res.status(500).json({ message: "Couldn't create the account. Please try again." });
    }
    serverError(res, err);
  }
});

// --- DELETE a user ---
router.delete("/users/:id", authMiddleware, requireAdmin, async (req, res) => {
  try {
    if (!(await passwordGate(req, res))) return;
    if (req.params.id === String(req.user.id)) {
      return res.status(400).json({ message: "You can't delete your own account" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.isSuperAdmin) {
      return res.status(403).json({ message: "The super admin account can't be deleted" });
    }
    if (user.role === "admin" && !(await isSuper(req.user.id))) {
      return res.status(403).json({ message: "Only the super admin can delete admins" });
    }
    if (user.role === "instructor") {
      const owned = await Course.countDocuments({ instructorId: user._id });
      if (owned > 0) {
        return res.status(400).json({ message: `This instructor owns ${owned} course(s). Remove those first.` });
      }
    }
    if (user.role === "student") {
      await Enrollment.deleteMany({ studentId: user._id });
      await Submission.deleteMany({ studentId: user._id });
      await QuizResult.deleteMany({ studentId: user._id });
    }

    logAdmin(req.user.id, `Deleted ${user.role} account`, `${user.name} (${user.username || user.email})`);
    await user.deleteOne();
    authMiddleware.clearAuthCache(user._id);
    res.json({ message: "User deleted" });
  } catch (err) {
    serverError(res, err);
  }
});

// --- RESET a user's password (shows a temporary one) ---
router.put("/users/:id/reset-password", authMiddleware, requireAdmin, async (req, res) => {
  if (!(await passwordGate(req, res))) return;
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (String(user._id) === String(req.user.id)) {
      return res.status(400).json({ message: "Use your Profile page to change your own password" });
    }
    if (user.isSuperAdmin) {
      return res.status(403).json({ message: "The super admin's password can only be reset from the server settings" });
    }
    if (user.role === "admin" && !(await isSuper(req.user.id))) {
      return res.status(403).json({ message: "Only the super admin can reset an admin's password" });
    }

    const tempPassword = generateTempPassword();
    user.password = await bcrypt.hash(tempPassword, 10);
    user.mustChangePassword = true;
    user.passwordChangedAt = new Date();
    await user.save();
    authMiddleware.clearAuthCache(user._id);

    logAdmin(req.user.id, "Reset the password of", `${user.name} (${user.username || user.email})`);
    res.json({ tempPassword, username: user.username || null, email: user.email || null });
  } catch (err) {
    serverError(res, err);
  }
});

// --- dashboard stats ---
router.get("/stats", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      months.push({
        y: d.getUTCFullYear(),
        m: d.getUTCMonth() + 1,
        label: d.toLocaleString("en", { month: "short", timeZone: "UTC" }),
      });
    }
    const start = new Date(Date.UTC(months[0].y, months[0].m - 1, 1));

    const [students, instructors, admins, courses, enrollments, signupRows, topCourses] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "instructor" }),
      User.countDocuments({ role: "admin" }),
      Course.countDocuments(),
      Enrollment.countDocuments(),
      User.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
      ]),
      Enrollment.aggregate([
        { $group: { _id: "$courseId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "course" } },
        { $unwind: "$course" },
        { $project: { _id: 0, title: "$course.title", count: 1 } },
      ]),
    ]);

    const signups = months.map(({ y, m, label }) => {
      const row = signupRows.find((r) => r._id.y === y && r._id.m === m);
      return { month: label, users: row ? row.count : 0 };
    });

    res.json({ students, instructors, admins, courses, enrollments, signups, topCourses });
  } catch (err) {
    serverError(res, err);
  }
});

// --- recent admin activity ---
router.get("/activity", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const logs = await AdminLog.find()
      .sort({ timestamp: -1 })
      .limit(8)
      .populate("adminId", "name")
      .lean();
    res.json(logs);
  } catch (err) {
    serverError(res, err);
  }
});

module.exports = router;