// models/Assignment.js
const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema({
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
  title: { type: String, required: true },
  description: String,
  dueDate: Date,
  filePath: String, // store uploaded file path
}, { timestamps: true });

module.exports = mongoose.model("Assignment", assignmentSchema);
