// routes/assignmentRoutes.js

// at top of assignmentRoutes.js or server.js
const fs = require("fs");
const uploadDir = "uploads/assignments";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const Assignment = require("../models/Assignment");
const authMiddleware = require("../middleware/authMiddleware");
const Enrollment = require("../models/Enrollment");

// configure storage (uploads/ folder)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/assignments"); // create this folder
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

// ---------------------------
// POST /api/assignments/:courseId  (Instructor creates assignment)
// ---------------------------
router.post(
  "/:courseId",
  authMiddleware,
  upload.single("file"), // the field name from frontend
  async (req, res) => {
    try {
      if (req.user.role !== "instructor") {
        return res.status(403).json({ msg: "Only instructors can create assignments" });
      }

      const assignment = await Assignment.create({
        courseId: req.params.courseId,
        title: req.body.title,
        description: req.body.description,
        dueDate: req.body.dueDate,
        filePath: req.file ? req.file.path : null,
      });

      res.status(201).json(assignment);
    } catch (err) {
      console.error("❌ Error creating assignment:", err);
      res.status(500).json({ msg: "Server error" });
    }
  }
);

// GET /api/assignments/myassignments  (Student view)


// routes/assignmentRoutes.js - debug version of /myassignments
// routes/assignmentRoutes.js
router.get("/myassignments", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({ msg: "Only students can view this" });
    }

    // find enrollments
    const enrollments = await Enrollment.find({ studentId: req.user.id }).lean();

    const courseIds = enrollments.map((e) =>
      e.courseId && e.courseId._id ? e.courseId._id : e.courseId
    );

    // query assignments
    const assignments = await Assignment.find({ courseId: { $in: courseIds } })
      .populate("courseId", "title")
      .lean();

    // return assignments array only
    return res.json(assignments);
  } catch (err) {
    console.error("❌ Error fetching student assignments:", err);
    res.status(500).json({ msg: "Server error" });
  }
});



// ---------------------------
// GET /api/assignments/:courseId  (List assignments for a course)
// ---------------------------
router.get("/:courseId", authMiddleware, async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const assignments = await Assignment.find({ courseId: req.params.courseId });
    res.json(assignments);
  } catch (err) {
    console.error("❌ Error fetching assignments:", err);
    res.status(500).json({ msg: "Server error" });
  }
});



module.exports = router;
