// routes/assignmentRoutes.js
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const router = express.Router();
const { getSettings } = require("../utils/settings");


const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const authMiddleware = require("../middleware/authMiddleware");

// ---------- uploads ----------
const uploadDir = path.join(__dirname, "..", "uploads", "assignments");
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED = [".pdf", ".doc", ".docx", ".txt", ".png", ".jpg", ".jpeg", ".zip"];
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error("File type not allowed"));
  },
});

const uploadSingle = (req, res, next) =>
  upload.single("file")(req, res, (err) =>
    err ? res.status(400).json({ message: err.message }) : next()
  );

const toUrlPath = (file) => (file ? `uploads/assignments/${file.filename}` : null);

const ownsCourse = async (userId, courseId) => {
  const course = await Course.findById(courseId).select("instructorId");
  return !!course && String(course.instructorId) === String(userId);
};

const serverError = (res, err, label) => {
  console.error(`❌ ${label}:`, err);
  res.status(500).json({ message: "Server error" });
};

// ---------- STUDENT: assignments for my enrolled courses ----------
router.get("/myassignments", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can view this" });
    }
    const enrollments = await Enrollment.find({ studentId: req.user.id }).lean();
    const courseIds = enrollments.map((e) => e.courseId);
    const assignments = await Assignment.find({ courseId: { $in: courseIds } })
      .populate("courseId", "title")
      .sort({ dueDate: 1 })
      .lean();
    res.json(assignments);
  } catch (err) {
    serverError(res, err, "myassignments");
  }
});

// ---------- STUDENT: my submissions (status + grade) ----------
router.get("/my-submissions", authMiddleware, async (req, res) => {
  try {
    const subs = await Submission.find({ studentId: req.user.id }).lean();
    res.json(subs);
  } catch (err) {
    serverError(res, err, "my-submissions");
  }
});

// ---------- STUDENT: performance summary ----------
router.get("/my-performance", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can view this" });
    }

    const enrollments = await Enrollment.find({ studentId: req.user.id })
      .populate("courseId", "title")
      .lean();
    const courses = enrollments.map((e) => e.courseId).filter(Boolean);

    const assignments = await Assignment.find({
      courseId: { $in: courses.map((c) => c._id) },
    }).lean();
    const subs = await Submission.find({
      studentId: req.user.id,
      assignmentId: { $in: assignments.map((a) => a._id) },
    }).lean();

    const subByAssignment = new Map(subs.map((s) => [String(s.assignmentId), s]));
    const avgOf = (grades) =>
      grades.length ? Math.round(grades.reduce((sum, g) => sum + g, 0) / grades.length) : null;

    const perCourse = courses.map((course) => {
      const list = assignments.filter((a) => String(a.courseId) === String(course._id));
      const submitted = list.filter((a) => subByAssignment.has(String(a._id)));
      const grades = submitted
        .map((a) => subByAssignment.get(String(a._id)).grade)
        .filter((g) => g != null);
      return {
        courseId: course._id,
        title: course.title,
        total: list.length,
        submitted: submitted.length,
        graded: grades.length,
        average: avgOf(grades),
      };
    });

    const gradedSubs = subs.filter((s) => s.grade != null);
    const assignmentById = new Map(assignments.map((a) => [String(a._id), a]));
    const courseTitle = new Map(courses.map((c) => [String(c._id), c.title]));

    const recentGrades = gradedSubs
      .sort((a, b) => new Date(b.updatedAt || b.submittedAt) - new Date(a.updatedAt || a.submittedAt))
      .slice(0, 6)
      .map((s) => {
        const a = assignmentById.get(String(s.assignmentId));
        return {
          assignmentTitle: a?.title,
          courseTitle: courseTitle.get(String(a?.courseId)),
          grade: s.grade,
          feedback: s.feedback,
          gradedAt: s.updatedAt || s.submittedAt,
        };
      });

    res.json({
      overallAverage: avgOf(gradedSubs.map((s) => s.grade)),
      totalAssignments: assignments.length,
      submitted: subs.length,
      graded: gradedSubs.length,
      perCourse,
      recentGrades,
    });
  } catch (err) {
    serverError(res, err, "my-performance");
  }
});

// ---------- INSTRUCTOR: create assignment ----------
router.post("/:courseId", authMiddleware, uploadSingle, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can create assignments" });
    }
    if (!(await ownsCourse(req.user.id, req.params.courseId))) {
      return res.status(403).json({ message: "You can only add assignments to your own courses" });
    }
    const { title, description, dueDate } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }
    const assignment = await Assignment.create({
      courseId: req.params.courseId,
      title: title.trim(),
      description,
      dueDate: dueDate || undefined,
      filePath: toUrlPath(req.file),
    });
    res.status(201).json(assignment);
  } catch (err) {
    serverError(res, err, "create assignment");
  }
});

// ---------- List assignments of a course ----------
router.get("/:courseId", authMiddleware, async (req, res) => {
  try {
    const assignments = await Assignment.find({ courseId: req.params.courseId }).sort({ createdAt: -1 });
    res.json(assignments);
  } catch (err) {
    serverError(res, err, "list assignments");
  }
});

// ---------- INSTRUCTOR: submissions of one assignment ----------
router.get("/:assignmentId/submissions", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can view submissions" });
    }
    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });
    if (!(await ownsCourse(req.user.id, assignment.courseId))) {
      return res.status(403).json({ message: "Not your course" });
    }
    const subs = await Submission.find({ assignmentId: assignment._id })
      .populate("studentId", "name username email studentClass")
      .sort({ submittedAt: -1 });
    res.json(subs);
  } catch (err) {
    serverError(res, err, "assignment submissions");
  }
});

// ---------- STUDENT: submit (or re-submit until graded) ----------
router.post("/:assignmentId/submit", authMiddleware, uploadSingle, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ message: "Only students can submit" });
    }
    if ((await getSettings()).pauseSubmissions) {
      return res.status(403).json({ message: "Submissions are paused right now. Please check back later." });
    }
    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });

    const enrolled = await Enrollment.findOne({ studentId: req.user.id, courseId: assignment.courseId });
    if (!enrolled) return res.status(403).json({ message: "You are not enrolled in this course" });

    const existing = await Submission.findOne({ assignmentId: assignment._id, studentId: req.user.id });
    if (existing && existing.grade != null) {
      return res.status(400).json({ message: "Already graded, so it can't be changed" });
    }

    const answerText = (req.body.answerText || "").trim();
    if (!answerText && !req.file) {
      return res.status(400).json({ message: "Write an answer or attach a file" });
    }

    const update = { answerText, submittedAt: new Date() };
    if (req.file) update.fileUrl = toUrlPath(req.file);

    const submission = await Submission.findOneAndUpdate(
      { assignmentId: assignment._id, studentId: req.user.id },
      { $set: update },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(submission);
  } catch (err) {
    serverError(res, err, "submit");
  }
});

// ---------- INSTRUCTOR: delete assignment (and its submissions) ----------
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can delete assignments" });
    }
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: "Assignment not found" });
    if (!(await ownsCourse(req.user.id, assignment.courseId))) {
      return res.status(403).json({ message: "Not your course" });
    }
    await Submission.deleteMany({ assignmentId: assignment._id });
    await assignment.deleteOne();
    res.json({ message: "Assignment deleted" });
  } catch (err) {
    serverError(res, err, "delete assignment");
  }
});

module.exports = router;