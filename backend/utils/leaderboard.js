// utils/leaderboard.js
const User = require("../models/User");
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");

// The scoring rules. They're also sent to the app, so its "How it works" panel always matches.
const RULES = {
  weights: { quality: 60, breadth: 20, reliability: 20 }, // out of 100 points
  minItems: 3, // graded assignments + quizzes needed to appear on the board
  fullLoad: 3, // courses needed for full breadth points
  priorScore: 60, // averages are pulled toward this until there are enough results...
  priorWeight: 6, // ...as if the student already had this many results at that score
  onTimePrior: 0.8,
  onTimePriorWeight: 2,
  tiers: { gold: 80, silver: 65, bronze: 50 },
};

const DAY = 86400000;
const TTL_MS = 60 * 1000; // computed at most once a minute, to go easy on the free database
const cache = new Map(); // period -> { at, rows }

const round1 = (n) => Math.round(n * 10) / 10;

const group = (arr, keyFn) => {
  const map = new Map();
  arr.forEach((item) => {
    const k = keyFn(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  });
  return map;
};

const tierOf = (score) =>
  score >= RULES.tiers.gold
    ? "Gold"
    : score >= RULES.tiers.silver
    ? "Silver"
    : score >= RULES.tiers.bronze
    ? "Bronze"
    : "Rising";

const publicName = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Student";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
};

async function computeAll(period) {
  const hit = cache.get(period);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.rows;

  const now = Date.now();
  const from = period === "month" ? now - 30 * DAY : null;
  const inWindow = (d) => {
    if (!d) return false;
    const t = new Date(d).getTime();
    return t <= now && (from === null || t >= from);
  };

  const students = await User.find({ role: "student" })
    .select("name username studentClass hideFromLeaderboard")
    .lean();
  const studentIds = students.map((s) => s._id);

  const enrollments = await Enrollment.find({ studentId: { $in: studentIds } })
    .select("studentId courseId createdAt")
    .lean();
  const courseIds = [...new Map(enrollments.map((e) => [String(e.courseId), e.courseId])).values()];

  const [assignments, quizzes] = await Promise.all([
    Assignment.find({ courseId: { $in: courseIds } }).select("courseId dueDate").lean(),
    Quiz.find({ courseId: { $in: courseIds } }).select("_id").lean(),
  ]);
  const [subs, results] = await Promise.all([
    Submission.find({ assignmentId: { $in: assignments.map((a) => a._id) } })
      .select("studentId assignmentId grade submittedAt")
      .lean(),
    QuizResult.find({ quizId: { $in: quizzes.map((q) => q._id) } })
      .select("studentId courseId score total timedOut submittedAt")
      .lean(),
  ]);

  const enrollByStudent = group(enrollments, (e) => String(e.studentId));
  const assignmentsByCourse = group(assignments, (a) => String(a.courseId));
  const subsByStudent = group(subs, (s) => String(s.studentId));
  const resultsByStudent = group(results, (r) => String(r.studentId));

  const rows = students.map((s) => {
    const sid = String(s._id);
    const enrolls = enrollByStudent.get(sid) || [];
    const mySubs = new Map((subsByStudent.get(sid) || []).map((x) => [String(x.assignmentId), x]));

    const scores = []; // 0..100 for every graded assignment and every quiz
    const onTimeItems = []; // 1 = on time, 0.5 = late, 0 = missing
    const activeCourses = new Set();

    for (const e of enrolls) {
      const cid = String(e.courseId);
      const joined = new Date(e.createdAt).getTime();
      for (const a of assignmentsByCourse.get(cid) || []) {
        const sub = mySubs.get(String(a._id));
        if (sub && sub.grade != null && inWindow(sub.submittedAt)) {
          scores.push(sub.grade);
          activeCourses.add(cid);
        }
        if (a.dueDate) {
          const due = new Date(a.dueDate).getTime();
          // only deadlines in the window, and only ones after the student joined the course
          if (inWindow(a.dueDate) && due >= joined) {
            if (!sub) onTimeItems.push(0);
            else onTimeItems.push(new Date(sub.submittedAt).getTime() <= due ? 1 : 0.5);
          }
        }
      }
    }

    for (const r of resultsByStudent.get(sid) || []) {
      if (!inWindow(r.submittedAt)) continue;
      scores.push(r.total ? (r.score / r.total) * 100 : 0);
      activeCourses.add(String(r.courseId));
      onTimeItems.push(r.timedOut ? 0.5 : 1);
    }

    const n = scores.length;
    const sum = scores.reduce((a, b) => a + b, 0);
    const quality = (sum + RULES.priorScore * RULES.priorWeight) / (n + RULES.priorWeight); // 0..100
    const breadth = Math.min(1, activeCourses.size / RULES.fullLoad); // 0..1
    const onTimeSum = onTimeItems.reduce((a, b) => a + b, 0);
    const reliability =
      (onTimeSum + RULES.onTimePrior * RULES.onTimePriorWeight) /
      (onTimeItems.length + RULES.onTimePriorWeight); // 0..1

    const w = RULES.weights;
    const score = (w.quality * quality) / 100 + w.breadth * breadth + w.reliability * reliability;

    return {
      _id: s._id,
      name: s.name,
      username: s.username,
      studentClass: s.studentClass || "",
      hidden: !!s.hideFromLeaderboard,
      score: round1(score),
      tier: tierOf(score),
      quality: Math.round(quality),
      breadth: Math.round(breadth * 100),
      reliability: Math.round(reliability * 100),
      items: n,
      courses: activeCourses.size,
      average: n ? Math.round(sum / n) : null,
      onTime: onTimeItems.length ? Math.round((onTimeSum / onTimeItems.length) * 100) : null,
      eligible: n >= RULES.minItems,
    };
  });

  cache.set(period, { at: Date.now(), rows });
  return rows;
}

// sorts by score (then quality, then number of results) and gives ties the same rank
function rankRows(list) {
  const sorted = [...list].sort(
    (a, b) =>
      b.score - a.score || b.quality - a.quality || b.items - a.items || a.name.localeCompare(b.name)
  );
  let lastScore = null;
  let lastRank = 0;
  return sorted.map((r, i) => {
    if (r.score !== lastScore) {
      lastRank = i + 1;
      lastScore = r.score;
    }
    return { ...r, rank: lastRank };
  });
}

const clearLeaderboardCache = () => cache.clear();

module.exports = { RULES, round1, computeAll, rankRows, publicName, clearLeaderboardCache };