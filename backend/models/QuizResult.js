const mongoose = require("mongoose");

const quizResultSchema = new mongoose.Schema(
  {
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    answers: [{ type: Number }],
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// one attempt per student per quiz
quizResultSchema.index({ quizId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model("QuizResult", quizResultSchema);