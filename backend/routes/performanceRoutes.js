// routes/performanceRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const authMiddleware = require("../middleware/authMiddleware");
const { studentReport, studentSummaries, instructorSummaries } = require("../utils/performance");

router.param("id", (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(404).json({ message: "Not found" })
);

const serverError = (res, err, label) => {
  console.error(`❌ ${label}:`, err);
  res.status(500).json({ message: "Server error" });
};

const requireRoles = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: "Not allowed" });

// Instructors only ever see their own courses; admins (null) see everything
const scopeFor = async (req) => {
  if (req.user.role === "admin") return null;
  const courses = await Course.find({ instructorId: req.user.id }).select("_id").lean();
  return courses.map((c) => c._id);
};

// ---------- STUDENT: my own report ----------
router.get("/me", authMiddleware, requireRoles("student"), async (req, res) => {
  try {
    res.json(await studentReport(req.user.id));
  } catch (err) {
    serverError(res, err, "my performance");
  }
});

// ---------- INSTRUCTOR / ADMIN: list of students ----------
router.get("/students", authMiddleware, requireRoles("instructor", "admin"), async (req, res) => {
  try {
    const scope = await scopeFor(req);

    let students;
    if (scope) {
      const ids = await Enrollment.distinct("studentId", { courseId: { $in: scope } });
      students = await User.find({ _id: { $in: ids }, role: "student" })
        .select("name username email studentClass")
        .sort({ name: 1 })
        .lean();
    } else {
      students = await User.find({ role: "student" })
        .select("name username email studentClass")
        .sort({ name: 1 })
        .limit(1000)
        .lean();
    }

    const summaries = await studentSummaries(students.map((s) => s._id), scope);
    res.json(
      students.map((s) => ({
        _id: s._id,
        name: s.name,
        email: s.email,
        ...(summaries.get(String(s._id)) || {}),
      }))
    );
  } catch (err) {
    serverError(res, err, "students performance");
  }
});

// ---------- INSTRUCTOR / ADMIN: one student's report ----------
router.get("/students/:id", authMiddleware, requireRoles("instructor", "admin"), async (req, res) => {
  try {
    const scope = await scopeFor(req);
    const student = await User.findOne({ _id: req.params.id, role: "student" })
      .select("name username email studentClass")
      .lean();
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (scope) {
      const inMyCourses = await Enrollment.exists({
        studentId: student._id,
        courseId: { $in: scope },
      });
      if (!inMyCourses) {
        return res.status(403).json({ message: "This student isn't enrolled in any of your courses" });
      }
    }

    const report = await studentReport(student._id, scope);
    res.json({ student, ...report });
  } catch (err) {
    serverError(res, err, "student report");
  }
});

// ---------- ADMIN: instructors ----------
router.get("/instructors", authMiddleware, requireRoles("admin"), async (req, res) => {
  try {
    const instructors = await User.find({ role: "instructor" }).select("name username email studentClass").sort({ name: 1 }).lean();
    const summaries = await instructorSummaries(instructors.map((i) => i._id));
    res.json(
      instructors.map((i) => {
        const { perCourse, ...rest } = summaries.get(String(i._id));
        return { _id: i._id, name: i.name, email: i.email, ...rest };
      })
    );
  } catch (err) {
    serverError(res, err, "instructors performance");
  }
});

router.get("/instructors/:id", authMiddleware, requireRoles("admin"), async (req, res) => {
  try {
    const instructor = await User.findOne({ _id: req.params.id, role: "instructor" })
      .select("name username email studentClass")
      .lean();
    if (!instructor) return res.status(404).json({ message: "Instructor not found" });

    const summaries = await instructorSummaries([instructor._id]);
    res.json({ instructor, ...summaries.get(String(instructor._id)) });
  } catch (err) {
    serverError(res, err, "instructor report");
  }
});

module.exports = router;