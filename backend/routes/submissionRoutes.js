const express = require("express");
const router = express.Router();
const Submission = require("../models/Submission");
const authMiddleware = require("../middleware/authMiddleware");
const Assignment = require("../models/Assignment");

// GET all submissions for a course
router.get("/course/:courseId", authMiddleware, async (req, res) => {
  try {
    const assignments = await Assignment.find({ courseId: req.params.courseId }).select("_id");
    const submissions = await Submission.find({
      assignmentId: { $in: assignments.map((a) => a._id) },
    })
      .populate("studentId", "name email")
      .populate("assignmentId", "title");
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch submissions" });
  }
});

// PUT grade a submission
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    if (!["instructor", "admin"].includes(req.user.role)) {
    return res.status(403).json({ message: "Only instructors can grade" });
    }
    const { grade, feedback } = req.body;
    const updated = await Submission.findByIdAndUpdate(
      req.params.id,
      { grade, feedback },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: "Failed to update submission" });
  }
});

module.exports = router;
