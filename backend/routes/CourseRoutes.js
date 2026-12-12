const express = require("express");
const router = express.Router();
const Course = require("../models/Course");
const  verifyToken  = require("../middleware/authMiddleware");
const multer = require("multer");
const fs = require("fs");
const uploadPath = "uploads/thumbnails";
const authMiddleware = require("../middleware/authMiddleware");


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
router.post("/create", verifyToken, upload.single("thumbnail"), async (req, res) => {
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
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json({ success: true, courses });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Get Single Course by ID
router.get("/:id", async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("instructorId", "name email");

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
router.put("/:id", verifyToken, upload.single("thumbnail"), async (req, res) => {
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

    const updated = await Course.findByIdAndUpdate(req.params.id, updatedFields, { new: true });

    if (!updated) return res.status(404).json({ success: false, message: "Course not found" });

    res.json({ success: true, message: "Course updated successfully", course: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Delete Course
router.delete("/:id", verifyToken, async (req, res) => {
  try {
    const deleted = await Course.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, message: "Course not found" });

    res.json({ success: true, message: "Course deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
});

// ✅ Enroll in a course
router.post("/:id/enroll", verifyToken, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    const userId = req.user.id;

    // Prevent duplicate enrollment
    if (course.enrolledStudents && course.enrolledStudents.includes(userId)) {
      return res.status(400).json({ success: false, message: "Already enrolled" });
    }

    // Add the user to the course
    course.enrolledStudents = course.enrolledStudents || [];
    course.enrolledStudents.push(userId);
    await course.save();

    res.status(200).json({ success: true, message: "Enrolled successfully" });
  } catch (err) {
    console.error("Enrollment error:", err);
    res.status(500).json({ success: false, message: "Server error during enrollment" });
  }
});





module.exports = router;
