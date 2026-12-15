const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Material = require("../models/Material");
const Settings = require("../models/Settings");
const AdminLog = require("../models/AdminLog");
const authMiddleware = require("../middleware/authMiddleware");

const { EJSON } = mongoose.mongo.BSON;

const MODELS = {
  users: User,
  courses: Course,
  enrollments: Enrollment,
  assignments: Assignment,
  submissions: Submission,
  quizzes: Quiz,
  quizresults: QuizResult,
  materials: Material,
  settings: Settings,
  adminlogs: AdminLog,
};

router.get("/download", authMiddleware, async (req, res) => {
  try {
    if (!(await User.exists({ _id: req.user.id, role: "admin", isSuperAdmin: true }))) {
      return res.status(403).json({ message: "Only the super admin can download a backup" });
    }

    const data = {};
    for (const [name, Model] of Object.entries(MODELS)) {
      data[name] = await Model.find().lean();
    }

    const payload = EJSON.stringify(
      { app: "EduSphere", version: 1, exportedAt: new Date().toISOString(), data },
      { relaxed: false }
    );

    res.setHeader("Content-Type", "application/json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="edusphere-backup-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.send(payload);
  } catch (err) {
    console.error("❌ Backup failed:", err);
    res.status(500).json({ message: "Backup failed" });
  }
});

module.exports = router;