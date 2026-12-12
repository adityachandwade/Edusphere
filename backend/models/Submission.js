const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    answerText: { type: String },
    fileUrl: { type: String }, // optional file upload link
    submittedAt: { type: Date, default: Date.now },
    grade: { type: Number }, // optional grading
    feedback: { type: String }, // instructor feedback
  },
  { timestamps: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
