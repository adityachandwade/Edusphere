// routes/quizRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const QuizAttempt = require("../models/QuizAttempt");
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings } = require("../utils/settings");

const PAUSED_MESSAGE = "Quizzes are paused right now. Please check back later.";
const MAX_QUESTIONS = 100;
const GRACE_SECONDS = 45; // network delay allowance for timed quizzes
const IMAGE_URL_OK = /^(https?:\/\/|uploads\/)/i;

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

const getOrCreateAttempt = async (quizId, studentId) => {
  try {
    return await QuizAttempt.findOneAndUpdate(
      { quizId, studentId },
      { $setOnInsert: { startedAt: new Date() } },
      { upsert: true, new: true }
    ).lean();
  } catch (err) {
    if (err.code === 11000) return QuizAttempt.findOne({ quizId, studentId }).lean();
    throw err;
  }
};

const validateQuiz = (body) => {
  const title = String(body.title || "").trim();
  if (!title) return { error: "Title is required" };
  if (title.length > 120) return { error: "Title is too long (max 120 characters)" };

  const timeLimitMinutes = Number(body.timeLimitMinutes || 0);
  if (!Number.isInteger(timeLimitMinutes) || timeLimitMinutes < 0 || timeLimitMinutes > 300) {
    return { error: "Time limit must be between 0 and 300 minutes" };
  }
  const shuffle = body.shuffle === true;

  const raw = Array.isArray(body.questions) ? body.questions : [];
  if (raw.length < 1 || raw.length > MAX_QUESTIONS) {
    return { error: `A quiz needs between 1 and ${MAX_QUESTIONS} questions` };
  }

  const questions = [];
  for (let i = 0; i < raw.length; i++) {
    const n = i + 1;
    const questionText = String(raw[i]?.questionText || "").trim();
    const options = Array.isArray(raw[i]?.options) ? raw[i].options.map((o) => String(o).trim()) : [];
    const correctAnswer = Number(raw[i]?.correctAnswer);
    const imageUrl = String(raw[i]?.imageUrl || "").trim();
    const explanation = String(raw[i]?.explanation || "").trim();

    if (!questionText) return { error: `Question ${n} is empty` };
    if (questionText.length > 2000) return { error: `Question ${n} is too long (max 2000 characters)` };
    if (options.length < 2 || options.length > 6 || options.some((o) => !o)) {
      return { error: `Question ${n} needs 2 to 6 non-empty options` };
    }
    if (options.some((o) => o.length > 500)) return { error: `An option in question ${n} is too long` };
    if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
      return { error: `Question ${n} needs a correct answer` };
    }
    if (imageUrl && !IMAGE_URL_OK.test(imageUrl)) return { error: `Question ${n} has an invalid image` };
    if (explanation.length > 2000) return { error: `Explanation for question ${n} is too long` };

    questions.push({ questionText, options, correctAnswer, imageUrl, explanation });
  }
  return { title, questions, timeLimitMinutes, shuffle };
};

const buildReview = (quiz, answers) =>
  quiz.questions.map((q, i) => {
    const a = answers?.[i];
    return {
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      imageUrl: q.imageUrl || "",
      explanation: q.explanation || "",
      selected: Number.isInteger(a) && a >= 0 ? a : null,
    };
  });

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
          timeLimitMinutes: q.timeLimitMinutes || 0,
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
          timeLimitMinutes: q.timeLimitMinutes || 0,
          shuffle: !!q.shuffle,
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
    const { error, title, questions, timeLimitMinutes, shuffle } = validateQuiz(req.body);
    if (error) return res.status(400).json({ message: error });

    const quiz = await Quiz.create({
      courseId: req.params.courseId,
      title,
      questions,
      timeLimitMinutes,
      shuffle,
    });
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
      .populate("studentId", "name username email studentClass")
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

    const timeLimitMinutes = quiz.timeLimitMinutes || 0;
    const base = {
      _id: quiz._id,
      title: quiz.title,
      course: quiz.courseId,
      timeLimitMinutes,
      shuffle: !!quiz.shuffle,
      questions: quiz.questions.map((q) => ({
        questionText: q.questionText,
        options: q.options,
        imageUrl: q.imageUrl || "",
      })),
    };

    const result = await QuizResult.findOne({ quizId: quiz._id, studentId: req.user.id }).lean();

    if (!result) {
      // not taken yet: starting is blocked while quizzes are paused
      if ((await getSettings()).pauseQuizzes) {
        return res.status(403).json({ message: PAUSED_MESSAGE });
      }

      let timeLeftSeconds = null;
      if (timeLimitMinutes > 0) {
        const attempt = await getOrCreateAttempt(quiz._id, req.user.id);
        const elapsed = (Date.now() - new Date(attempt.startedAt).getTime()) / 1000;
        timeLeftSeconds = Math.max(0, Math.round(timeLimitMinutes * 60 - elapsed));
      }
      return res.json({ ...base, timeLeftSeconds, result: null });
    }

    res.json({
      ...base,
      result: {
        score: result.score,
        total: result.total,
        submittedAt: result.submittedAt,
        timedOut: !!result.timedOut,
      },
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

    const raw = Array.isArray(req.body.answers) ? req.body.answers : [];
    if (raw.length !== quiz.questions.length) {
      return res.status(400).json({ message: "Invalid answers" });
    }
    // -1 means unanswered
    const cleaned = raw.map((a, i) =>
      Number.isInteger(a) && a >= 0 && a < quiz.questions[i].options.length ? a : -1
    );

    // time limit is enforced from the moment the student opened the quiz
    let timedOut = false;
    if ((quiz.timeLimitMinutes || 0) > 0) {
      const attempt = await QuizAttempt.findOne({ quizId: quiz._id, studentId: req.user.id }).lean();
      if (!attempt) return res.status(400).json({ message: "Please open the quiz before submitting" });
      const elapsed = (Date.now() - new Date(attempt.startedAt).getTime()) / 1000;
      timedOut = elapsed > quiz.timeLimitMinutes * 60 + GRACE_SECONDS;
    }
    const finalAnswers = timedOut ? cleaned.map(() => -1) : cleaned;

    const score = quiz.questions.reduce(
      (sum, q, i) => sum + (finalAnswers[i] === q.correctAnswer ? 1 : 0),
      0
    );

    let saved;
    try {
      saved = await QuizResult.create({
        quizId: quiz._id,
        studentId: req.user.id,
        courseId: quiz.courseId,
        score,
        total: quiz.questions.length,
        answers: finalAnswers,
        timedOut,
      });
    } catch (err) {
      if (err.code === 11000) return res.status(400).json({ message: "You've already taken this quiz" });
      throw err;
    }

    res.status(201).json({
      result: { score, total: quiz.questions.length, submittedAt: saved.submittedAt, timedOut },
      review: buildReview(quiz, finalAnswers),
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
    await QuizAttempt.deleteMany({ quizId: quiz._id });
    await quiz.deleteOne();
    res.json({ message: "Quiz deleted" });
  } catch (err) {
    serverError(res, err, "delete quiz");
  }
});

module.exports = router;