// routes/adminRoutes.js
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const Submission = require("../models/Submission");

const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Unauthorized" });
  }
  next();
};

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
    await newUser.save();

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
    }
    await user.deleteOne();
    res.json({ message: "User deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/stats", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const [students, instructors, admins, courses, enrollments] = await Promise.all([
      User.countDocuments({ role: "student" }),
      User.countDocuments({ role: "instructor" }),
      User.countDocuments({ role: "admin" }),
      Course.countDocuments(),
      Enrollment.countDocuments(),
    ]);
    res.json({ students, instructors, admins, courses, enrollments });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;