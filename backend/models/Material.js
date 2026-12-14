const mongoose = require("mongoose");

const materialSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    fileUrl: { type: String, required: true },
    fileName: { type: String, maxlength: 200 },
    fileExt: { type: String },
    size: { type: Number },
    publicId: { type: String, default: "" },
    resourceType: { type: String, default: "" },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);