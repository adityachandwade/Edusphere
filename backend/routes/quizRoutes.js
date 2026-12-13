// routes/quizRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings } = require("../utils/settings");

const PAUSED_MESSAGE = "Quizzes are paused right now. Please check back later.";

// invalid ids -> 404 instead of a 500 cast error
const badId = (res) => res.status(404).json({ message: "Not found" });
router.param("id", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : badId(res)));
router.param("courseId", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : badId(res)));

const serverError = (res, err, label) => {
  console.error(`❌ ${label}:`, err);
  res.status(500).json({ message: "Server error" });
};

const requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ message: `Only ${role}s can do this` });

const ownsCourse = async (userId, courseId) => {
  const course = await Course.findById(courseId).select("instructorId");
  return !!course && String(course.instructorId) === String(userId);
};

const isEnrolled = (studentId, courseId) => Enrollment.exists({ studentId, courseId });

const validateQuiz = (body) => {
  const title = String(body.title || "").trim();
  if (!title) return { error: "Title is required" };

  const raw = Array.isArray(body.questions) ? body.questions : [];
  if (raw.length < 1 || raw.length > 30) {
    return { error: "A quiz needs between 1 and 30 questions" };
  }

  const questions = [];
  for (let i = 0; i < raw.length; i++) {
    const questionText = String(raw[i]?.questionText || "").trim();
    const options = Array.isArray(raw[i]?.options) ? raw[i].options.map((o) => String(o).trim()) : [];
    const correctAnswer = Number(raw[i]?.correctAnswer);

    if (!questionText) return { error: `Question ${i + 1} is empty` };
    if (options.length < 2 || options.length > 6 || options.some((o) => !o)) {
      return { error: `Question ${i + 1} needs 2 to 6 non-empty options` };
    }
    if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
      return { error: `Question ${i + 1} needs a correct answer` };
    }
    questions.push({ questionText, options, correctAnswer });
  }
  return { title, questions };
};

const buildReview = (quiz, answers) =>
  quiz.questions.map((q, i) => ({
    questionText: q.questionText,
    options: q.options,
    correctAnswer: q.correctAnswer,
    selected: answers?.[i] ?? null,
  }));

// ---------- STUDENT: quizzes from my enrolled courses ----------
router.get("/my", authMiddleware, requireRole("student"), async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ studentId: req.user.id }).lean();
    const quizzes = await Quiz.find({ courseId: { $in: enrollments.map((e) => e.courseId) } })
      .populate("courseId", "title")
      .sort({ createdAt: -1 })
      .lean();
    const results = await QuizResult.find({
      studentId: req.user.id,
      quizId: { $in: quizzes.map((q) => q._id) },
    }).lean();
    const byQuiz = new Map(results.map((r) => [String(r.quizId), r]));

    res.json(
      quizzes.map((q) => {
        const r = byQuiz.get(String(q._id));
        return {
          _id: q._id,
          title: q.title,
          course: q.courseId,
          questionCount: q.questions.length,
          result: r ? { score: r.score, total: r.total, submittedAt: r.submittedAt } : null,
        };
      })
    );
  } catch (err) {
    serverError(res, err, "my quizzes");
  }
});

// ---------- INSTRUCTOR: quizzes of one of my courses ----------
router.get("/course/:courseId/manage", authMiddleware, requireRole("instructor"), async (req, res) => {
  try {
    if (!(await ownsCourse(req.user.id, req.params.courseId))) {
      return res.status(403).json({ message: "Not your course" });
    }
    const quizzes = await Quiz.find({ courseId: req.params.courseId }).sort({ createdAt: -1 }).lean();
    const stats = await QuizResult.aggregate([
      { $match: { quizId: { $in: quizzes.map((q) => q._id) } } },
      {
        $group: {
          _id: "$quizId",
          attempts: { $sum: 1 },
          avg: { $avg: { $multiply: [{ $divide: ["$score", "$total"] }, 100] } },
        },
      },
    ]);
    const statMap = new Map(stats.map((s) => [String(s._id), s]));

    res.json(
      quizzes.map((q) => {
        const s = statMap.get(String(q._id));
        return {
          _id: q._id,
          title: q.title,
          questionCount: q.questions.length,
          createdAt: q.createdAt,
          attempts: s ? s.attempts : 0,
          average: s ? Math.round(s.avg) : null,
        };
      })
    );
  } catch (err) {
    serverError(res, err, "manage quizzes");
  }
});

// ---------- INSTRUCTOR: create quiz ----------
router.post("/course/:courseId", authMiddleware, requireRole("instructor"), async (req, res) => {
  try {
    if (!(await ownsCourse(req.user.id, req.params.courseId))) {
      return res.status(403).json({ message: "You can only add quizzes to your own courses" });
    }
    const { error, title, questions } = validateQuiz(req.body);
    if (error) return res.status(400).json({ message: error });

    const quiz = await Quiz.create({ courseId: req.params.courseId, title, questions });
    res.status(201).json({ _id: quiz._id, title: quiz.title });
  } catch (err) {
    serverError(res, err, "create quiz");
  }
});

// ---------- INSTRUCTOR: results of a quiz ----------
router.get("/:id/results", authMiddleware, requireRole("instructor"), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    if (!(await ownsCourse(req.user.id, quiz.courseId))) {
      return res.status(403).json({ message: "Not your course" });
    }
    const results = await QuizResult.find({ quizId: quiz._id })
      .populate("studentId", "name email")
      .sort({ submittedAt: -1 })
      .lean();
    res.json({ title: quiz.title, questionCount: quiz.questions.length, results });
  } catch (err) {
    serverError(res, err, "quiz results");
  }
});

// ---------- STUDENT: open a quiz (no answers sent) or see my review ----------
router.get("/:id", authMiddleware, requireRole("student"), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate("courseId", "title").lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    if (!(await isEnrolled(req.user.id, quiz.courseId._id))) {
      return res.status(403).json({ message: "Enroll in this course to take its quiz" });
    }

    const base = {
      _id: quiz._id,
      title: quiz.title,
      course: quiz.courseId,
      questions: quiz.questions.map((q) => ({ questionText: q.questionText, options: q.options })),
    };

    const result = await QuizResult.findOne({ quizId: quiz._id, studentId: req.user.id }).lean();

    if (!result) {
      // not taken yet: starting is blocked while quizzes are paused
      if ((await getSettings()).pauseQuizzes) {
        return res.status(403).json({ message: PAUSED_MESSAGE });
      }
      return res.json({ ...base, result: null });
    }

    res.json({
      ...base,
      result: { score: result.score, total: result.total, submittedAt: result.submittedAt },
      review: buildReview(quiz, result.answers),
    });
  } catch (err) {
    serverError(res, err, "get quiz");
  }
});

// ---------- STUDENT: submit answers (graded on the server) ----------
router.post("/:id/submit", authMiddleware, requireRole("student"), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    if (!(await isEnrolled(req.user.id, quiz.courseId))) {
      return res.status(403).json({ message: "You are not enrolled in this course" });
    }
    if ((await getSettings()).pauseQuizzes) {
      return res.status(403).json({ message: PAUSED_MESSAGE });
    }
    if (await QuizResult.exists({ quizId: quiz._id, studentId: req.user.id })) {
      return res.status(400).json({ message: "You've already taken this quiz" });
    }

    const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
    const valid =
      answers.length === quiz.questions.length &&
      answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < quiz.questions[i].options.length);
    if (!valid) return res.status(400).json({ message: "Please answer every question" });

    const score = quiz.questions.reduce((sum, q, i) => sum + (answers[i] === q.correctAnswer ? 1 : 0), 0);

    let saved;
    try {
      saved = await QuizResult.create({
        quizId: quiz._id,
        studentId: req.user.id,
        courseId: quiz.courseId,
        score,
        total: quiz.questions.length,
        answers,
      });
    } catch (err) {
      if (err.code === 11000) return res.status(400).json({ message: "You've already taken this quiz" });
      throw err;
    }

    res.status(201).json({
      result: { score, total: quiz.questions.length, submittedAt: saved.submittedAt },
      review: buildReview(quiz, answers),
    });
  } catch (err) {
    serverError(res, err, "submit quiz");
  }
});

// ---------- INSTRUCTOR: delete quiz ----------
router.delete("/:id", authMiddleware, requireRole("instructor"), async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: "Quiz not found" });
    if (!(await ownsCourse(req.user.id, quiz.courseId))) {
      return res.status(403).json({ message: "Not your course" });
    }
    await QuizResult.deleteMany({ quizId: quiz._id });
    await quiz.deleteOne();
    res.json({ message: "Quiz deleted" });
  } catch (err) {
    serverError(res, err, "delete quiz");
  }
});

module.exports = router;