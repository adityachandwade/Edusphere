// routes/materialRoutes.js
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const router = express.Router();

const Material = require("../models/Material");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const authMiddleware = require("../middleware/authMiddleware");
const { saveFile, deleteFile } = require("../utils/storage");

const notFound = (res) => res.status(404).json({ message: "Not found" });
router.param("id", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : notFound(res)));
router.param("courseId", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : notFound(res)));

const ALLOWED = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".png", ".jpg", ".jpeg"];
const MAX_PER_COURSE = 100;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new Error("That file type isn't allowed. Use PDF, Word, PowerPoint, Excel, text or image files.")),
});

const uploadOne = (req, res, next) =>
  upload.single("file")(req, res, (err) => {
    if (!err) return next();
    res.status(400).json({
      message: err.code === "LIMIT_FILE_SIZE" ? "That file is too large (max 10 MB)" : err.message,
    });
  });

const ownsCourse = async (userId, courseId) => {
  const course = await Course.findById(courseId).select("instructorId");
  return !!course && String(course.instructorId) === String(userId);
};

// ---------- upload a file to a course ----------
router.post("/course/:courseId", authMiddleware, uploadOne, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can upload study material" });
    }
    if (!(await ownsCourse(req.user.id, req.params.courseId))) {
      return res.status(403).json({ message: "You can only add material to your own courses" });
    }
    if (!req.file) return res.status(400).json({ message: "Choose a file to upload" });
    if ((await Material.countDocuments({ courseId: req.params.courseId })) >= MAX_PER_COURSE) {
      return res.status(400).json({ message: `A course can have up to ${MAX_PER_COURSE} files` });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const baseName = path.basename(req.file.originalname, ext).slice(0, 120);
    const title = String(req.body.title || "").trim().slice(0, 120) || baseName;

    const stored = await saveFile(req.file, "course-materials");
    const material = await Material.create({
      courseId: req.params.courseId,
      title,
      fileUrl: stored.fileUrl,
      fileName: req.file.originalname.slice(0, 200),
      fileExt: ext.replace(".", ""),
      size: req.file.size,
      publicId: stored.publicId,
      resourceType: stored.resourceType,
      uploadedBy: req.user.id,
    });

    res.status(201).json(material);
  } catch (err) {
    console.error("❌ Material upload failed:", err.message);
    res.status(err.status || 500).json({ message: err.status ? err.message : "Upload failed. Please try again." });
  }
});

// ---------- list a course's files (instructor who owns it, enrolled students, admins) ----------
router.get("/course/:courseId", authMiddleware, async (req, res) => {
  try {
    const { role, id } = req.user;
    const { courseId } = req.params;

    if (role === "student") {
      if (!(await Enrollment.exists({ studentId: id, courseId }))) {
        return res.status(403).json({ message: "Enroll in this course to see its study material" });
      }
    } else if (role === "instructor") {
      if (!(await ownsCourse(id, courseId))) return res.status(403).json({ message: "Not your course" });
    }

    const items = await Material.find({ courseId }).sort({ createdAt: -1 }).lean();
    res.json(items.map(({ publicId, resourceType, uploadedBy, ...rest }) => rest));
  } catch (err) {
    console.error("❌ Material list failed:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- delete a file ----------
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) return res.status(404).json({ message: "File not found" });

    const allowed =
      req.user.role === "admin" ||
      (req.user.role === "instructor" && (await ownsCourse(req.user.id, material.courseId)));
    if (!allowed) return res.status(403).json({ message: "Not allowed" });

    await deleteFile(material);
    await material.deleteOne();
    res.json({ message: "File deleted" });
  } catch (err) {
    console.error("❌ Material delete failed:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;