const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const router = express.Router();

const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const QuizAttempt = require("../models/QuizAttempt");
const Material = require("../models/Material");
const verifyToken = require("../middleware/authMiddleware");
const { deleteFile } = require("../utils/storage");
const { SUBJECTS } = require("../utils/accounts");

router.param("id", (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(404).json({ success: false, message: "Course not found" })
);

const instructorOnly = (req, res, next) =>
  req.user.role === "instructor"
    ? next()
    : res.status(403).json({ success: false, message: "Only instructors can do this" });

// the form is sent as multipart, but carries no files
const parseForm = (req, res, next) =>
  multer().none()(req, res, (err) =>
    err ? res.status(400).json({ success: false, message: "Invalid form data" }) : next()
  );

const parseList = (value) => {
  if (value === undefined || value === "") return undefined;
  try {
    const arr = JSON.parse(value);
    return Array.isArray(arr) ? arr.map((v) => String(v).trim()).filter(Boolean).slice(0, 20) : [];
  } catch (e) {
    return [];
  }
};

const fail = (res, error) => {
  console.error("❌ Course route error:", error);
  res.status(500).json({ success: false, message: "Server error" });
};

// ---------- create ----------
router.post("/create", verifyToken, instructorOnly, parseForm, async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "").trim();
    const subject = String(req.body.subject || "Other");

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and description are required." });
    }
    if (title.length > 120) return res.status(400).json({ success: false, message: "That title is too long." });
    if (description.length > 2000) return res.status(400).json({ success: false, message: "That description is too long." });
    if (!SUBJECTS.includes(subject)) return res.status(400).json({ success: false, message: "Choose a valid subject." });

    const course = await Course.create({
      title,
      description,
      subject: SUBJECTS.includes(req.body.subject) ? req.body.subject : "Other",
      instructorId: req.user.id,
      videoUrls: parseList(req.body.videoUrls) || [],
      resourceLinks: parseList(req.body.resourceLinks) || [],
    });
    res.status(201).json({ success: true, message: "Course created successfully", course });
  } catch (error) {
    fail(res, error);
  }
});

// ---------- the signed-in instructor's own courses ----------
router.get("/my-courses", verifyToken, async (req, res) => {
  try {
    const courses = await Course.find({ instructorId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, count: courses.length, courses });
  } catch (error) {
    fail(res, error);
  }
});

router.get("/my", verifyToken, async (req, res) => {
  try {
    const courses = await Course.find({ instructorId: req.user.id }).sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    fail(res, error);
  }
});

// ---------- all courses (signed-in users) ----------
router.get("/", verifyToken, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("instructorId", "name")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, courses });
  } catch (error) {
    fail(res, error);
  }
});

// ---------- one course ----------
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).populate("instructorId", "name username");
    if (!course) return res.status(404).json({ success: false, message: "Course not found" });

    res.json({
      success: true,
      course: {
        ...course.toObject(),
        videoUrls: course.videoUrls || [],
        resourceLinks: course.resourceLinks || [],
      },
    });
  } catch (error) {
    fail(res, error);
  }
});

// ---------- update (owner only) ----------
router.put("/:id", verifyToken, instructorOnly, parseForm, async (req, res) => {
  try {
    const fields = {};

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title || title.length > 120) return res.status(400).json({ success: false, message: "Enter a valid title." });
      fields.title = title;
    }
    if (req.body.description !== undefined) {
      const description = String(req.body.description).trim();
      if (!description || description.length > 2000) {
        return res.status(400).json({ success: false, message: "Enter a valid description." });
      }
      fields.description = description;
    }
    if (req.body.subject !== undefined) {
      const subject = String(req.body.subject);
      if (!SUBJECTS.includes(subject)) return res.status(400).json({ success: false, message: "Choose a valid subject." });
      fields.subject = subject;
    }
    const videos = parseList(req.body.videoUrls);
    if (videos !== undefined) fields.videoUrls = videos;
    const links = parseList(req.body.resourceLinks);
    if (links !== undefined) fields.resourceLinks = links;

    const updated = await Course.findOneAndUpdate(
      { _id: req.params.id, instructorId: req.user.id },
      fields,
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: "Course not found" });

    res.json({ success: true, message: "Course updated successfully", course: updated });
  } catch (error) {
    fail(res, error);
  }
});

// ---------- delete (owner only) and everything that belongs to it ----------
router.delete("/:id", verifyToken, instructorOnly, async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({ _id: req.params.id, instructorId: req.user.id });
    if (!course) return res.status(404).json({ success: false, message: "Course not found" });

    const assignments = await Assignment.find({ courseId: course._id }).select("_id");
    const quizzes = await Quiz.find({ courseId: course._id }).select("_id");
    const materials = await Material.find({ courseId: course._id }).lean();

    await Promise.all(materials.map((m) => deleteFile(m)));
    await Promise.all([
      Submission.deleteMany({ assignmentId: { $in: assignments.map((a) => a._id) } }),
      QuizAttempt.deleteMany({ quizId: { $in: quizzes.map((q) => q._id) } }),
      QuizResult.deleteMany({ courseId: course._id }),
      Material.deleteMany({ courseId: course._id }),
      Assignment.deleteMany({ courseId: course._id }),
      Quiz.deleteMany({ courseId: course._id }),
      Enrollment.deleteMany({ courseId: course._id }),
    ]);

    res.json({ success: true, message: "Course deleted successfully" });
  } catch (error) {
    fail(res, error);
  }
});

module.exports = router;