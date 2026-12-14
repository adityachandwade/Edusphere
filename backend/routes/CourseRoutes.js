const express = require("express");
const router = express.Router();
const Course = require("../models/Course");
const  verifyToken  = require("../middleware/authMiddleware");
const multer = require("multer");
const fs = require("fs");
const uploadPath = "uploads/thumbnails";
const authMiddleware = require("../middleware/authMiddleware");
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Material = require("../models/Material");
const { deleteFile } = require("../utils/storage");

const instructorOnly = (req, res, next) =>
  req.user.role === "instructor"
    ? next()
    : res.status(403).json({ success: false, message: "Only instructors can do this" });


if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}


// ✅ Multer Storage (If already configured globally, skip this)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/thumbnails"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});

const upload = multer({ storage });

// ✅ Create Course (with thumbnail)
router.post("/create", verifyToken, instructorOnly,upload.single("thumbnail"), async (req, res) => {
  try {
    const { title, description, videoUrls, resourceLinks } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and Description are required." });
    }

    const newCourse = new Course({
      title,
      description,
      instructorId: req.user.id, 
      thumbnail: req.file ? `/uploads/thumbnails/${req.file.filename}` : null,
      videoUrls: videoUrls ? JSON.parse(videoUrls) : [],
      resourceLinks: resourceLinks ? JSON.parse(resourceLinks) : [],
    });

    const saved = await newCourse.save();
    res.status(201).json({ success: true, message: "Course created successfully", course: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Get only courses created by the logged-in user
router.get("/my-courses", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id; // ✅ Get from token

    const courses = await Course.find({ instructorId: userId }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    console.error("❌ Error fetching user courses:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user courses",
      error: error.message,
    });
  }
});

// ✅ Get only the logged-in user's created courses
// ✅ Get only courses created by the logged-in user
router.get("/my", verifyToken, async (req, res) => {
  try {
    const courses = await Course.find({ instructorId: req.user.id }).sort({ createdAt: -1 });
    res.json(courses); // ✅ Send array directly
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch your courses" });
  }
});


// ✅ Get All Courses
router.get("/", async (req, res) => {
  try {
    const courses = await Course.find().populate("instructorId", "name").sort({ createdAt: -1 });
    res.json({ success: true, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Get Single Course by ID
router.get("/:id", async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("instructorId", "name username email studentClass");

    if (!course)
      return res.status(404).json({ success: false, message: "Course not found" });

    res.json({
      success: true,
      course: {
        ...course.toObject(),
        videoUrls: course.videoUrls || [],
        resourceLinks: course.resourceLinks || [],
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});


// ✅ Update Course
router.put("/:id", verifyToken,instructorOnly, upload.single("thumbnail"), async (req, res) => {
  try {
    const { title, description, videoUrls, resourceLinks } = req.body;

    const updatedFields = {
      ...(title && { title }),
      ...(description && { description }),
      ...(videoUrls && { videoUrls: JSON.parse(videoUrls) }),
      ...(resourceLinks && { resourceLinks: JSON.parse(resourceLinks) }),
    };

    if (req.file) {
      updatedFields.thumbnail = `/uploads/thumbnails/${req.file.filename}`;
    }

    const updated = await Course.findOneAndUpdate(
      { _id: req.params.id, instructorId: req.user.id },
      updatedFields,
      { new: true }
    );

    if (!updated) return res.status(404).json({ success: false, message: "Course not found" });

    res.json({ success: true, message: "Course updated successfully", course: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Delete Course
router.delete("/:id", verifyToken, instructorOnly, async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({ _id: req.params.id, instructorId: req.user.id });
    if (!course) return res.status(404).json({ success: false, message: "Course not found" });

    const assignments = await Assignment.find({ courseId: course._id }).select("_id");
    await Submission.deleteMany({ assignmentId: { $in: assignments.map((a) => a._id) } });
    await Assignment.deleteMany({ courseId: course._id });
    await Enrollment.deleteMany({ courseId: course._id });
    await QuizResult.deleteMany({ courseId: course._id });
    await Quiz.deleteMany({ courseId: course._id });
    const mats = await Material.find({ courseId: course._id }).lean();
    await Promise.all(mats.map((m) => deleteFile(m)));
    await Material.deleteMany({ courseId: course._id });

    res.json({ success: true, message: "Course deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Enroll in a course





module.exports = router;
