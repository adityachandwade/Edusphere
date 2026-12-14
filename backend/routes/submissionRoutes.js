const express = require("express");
const router = express.Router();
const Submission = require("../models/Submission");
const authMiddleware = require("../middleware/authMiddleware");
const Assignment = require("../models/Assignment");
const Course = require("../models/Course");

// GET all submissions for a course
router.get("/course/:courseId", authMiddleware, async (req, res) => {
  try {
    const assignments = await Assignment.find({ courseId: req.params.courseId }).select("_id");
    const submissions = await Submission.find({
      assignmentId: { $in: assignments.map((a) => a._id) },
    })
      .populate("studentId", "name username email studentClass")
      .populate("assignmentId", "title");
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch submissions" });
  }
});

// PUT grade a submission
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can grade" });
    }
    const { grade, feedback } = req.body;
    const g = Number(grade);
    if (!Number.isFinite(g) || g < 0 || g > 100) {
      return res.status(400).json({ message: "Grade must be between 0 and 100" });
    }
    const submission = await Submission.findById(req.params.id).populate("assignmentId", "courseId");
    if (!submission) return res.status(404).json({ message: "Submission not found" });

    const course = await Course.findById(submission.assignmentId.courseId).select("instructorId");
    if (!course || String(course.instructorId) !== String(req.user.id)) {
      return res.status(403).json({ message: "Not your course" });
    }
    submission.grade = g;
    submission.feedback = feedback || "";
    await submission.save();
    res.json(submission);
  } catch (err) {
    res.status(500).json({ message: "Failed to update submission" });
  }
});

module.exports = router;
