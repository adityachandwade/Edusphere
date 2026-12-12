const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    instructorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    thumbnail: { type: String, default: null },

    videoUrls: [{ type: String }],
    resourceLinks: [{ type: String }],

    // ✅ NEW: Track enrolled students
    enrolledStudents: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User" }
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);
