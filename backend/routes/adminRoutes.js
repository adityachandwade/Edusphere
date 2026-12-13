// routes/adminRoutes.js
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const Submission = require("../models/Submission");
const AdminLog = require("../models/AdminLog");
const QuizResult = require("../models/QuizResult");
const crypto = require("crypto");

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Unauthorized" });
  }
  next();
};

const logAdmin = (adminId, action, target) =>
  AdminLog.create({ adminId, action, target }).catch((err) =>
    console.error("Admin log failed:", err.message)
  );

// --- GET all users ---
router.get("/users", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// --- CREATE new user ---
router.post("/users", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashed, role });
    await newUser.save(); logAdmin(req.user.id, `Created ${role} account`, newUser.email);

    const { password: _pw, ...safeUser } = newUser.toObject();
    res.status(201).json(safeUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });

    const { name, email, password, role } = req.body;
    if (!["student", "instructor", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
  }
});

// --- DELETE user ---
router.delete("/users/:id", authMiddleware, requireAdmin, async (req, res) => {
  try {
    if (req.params.id === String(req.user.id)) {
      return res.status(400).json({ message: "You can't delete your own account" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "admin" && (await User.countDocuments({ role: "admin" })) <= 1) {
      return res.status(400).json({ message: "Can't delete the last admin" });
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
    await user.deleteOne();logAdmin(req.user.id, `Deleted ${user.role} account`, `${user.name} (${user.email})`);
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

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

    const [students, instructors, admins, courses, enrollments, signupRows, topCourses] =
      await Promise.all([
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
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/activity", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const logs = await AdminLog.find()
      .sort({ timestamp: -1 })
      .limit(8)
      .populate("adminId", "name")
      .lean();
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

const generateTempPassword = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // no look-alike characters
  return Array.from(crypto.randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
};

router.put("/users/:id/reset-password", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (String(user._id) === String(req.user.id)) {
      return res.status(400).json({ message: "Use your Profile page to change your own password" });
    }

    const tempPassword = generateTempPassword();
    user.password = await bcrypt.hash(tempPassword, 10);
    user.mustChangePassword = true;
    await user.save();

    logAdmin(req.user.id, "Reset the password of", `${user.name} (${user.email})`);
    res.json({ tempPassword });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;