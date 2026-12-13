// routes/uploadRoutes.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const multer = require("multer");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const cloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

let cloudinary = null;
if (cloudinaryConfigured) {
  cloudinary = require("cloudinary").v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
} else {
  console.warn("⚠️  Cloudinary isn't configured. Quiz images will be saved on local disk (development only).");
}

// SVG is deliberately not allowed (it can contain scripts)
const EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed")),
});

const instructorOnly = (req, res, next) =>
  req.user.role === "instructor"
    ? next()
    : res.status(403).json({ message: "Only instructors can upload quiz images" });

router.post("/quiz-image", authMiddleware, instructorOnly, (req, res) => {
  upload.single("image")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        message: err.code === "LIMIT_FILE_SIZE" ? "Image is too large (max 3 MB)" : err.message,
      });
    }
    if (!req.file) return res.status(400).json({ message: "No image received" });

    try {
      if (cloudinary) {
        const url = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "quiz-images", resource_type: "image" },
            (error, result) => (error ? reject(error) : resolve(result.secure_url))
          );
          stream.end(req.file.buffer);
        });
        return res.json({ url });
      }

      if (process.env.NODE_ENV === "production") {
        return res.status(503).json({ message: "Image storage isn't configured on the server" });
      }

      const dir = path.join(__dirname, "..", "uploads", "quiz-images");
      fs.mkdirSync(dir, { recursive: true });
      const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${EXT[req.file.mimetype]}`;
      fs.writeFileSync(path.join(dir, name), req.file.buffer);
      res.json({ url: `uploads/quiz-images/${name}` });
    } catch (e) {
      console.error("❌ Image upload failed:", e.message);
      res.status(500).json({ message: "Image upload failed" });
    }
  });
});

module.exports = router;