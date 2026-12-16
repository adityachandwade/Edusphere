const express = require("express");
const router = express.Router();

const User = require("../models/User");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings } = require("../utils/settings");
const { CLASSES } = require("../utils/accounts");
const { RULES, round1, computeAll, rankRows, publicName, clearLeaderboardCache } = require("../utils/leaderboard");

router.get("/", authMiddleware, async (req, res) => {
  try {
    const settings = await getSettings();
    const enabled = settings.leaderboardEnabled !== false; // older settings records have no value yet
    const role = req.user.role;

    if (!enabled && role === "student") return res.json({ enabled: false });

    const period = req.query.period === "all" ? "all" : "month";
    const rows = await computeAll(period);

    // ---------- students ----------
    if (role === "student") {
      const me = rows.find((r) => String(r._id) === String(req.user.id));
      if (!me) return res.json({ enabled: true, period, rules: RULES, total: 0, top: [], you: null });

      const scope = req.query.scope === "all" || !me.studentClass ? "all" : "class";
      const pool = rankRows(
        rows.filter((r) => r.eligible && !r.hidden && (scope === "all" || r.studentClass === me.studentClass))
      );
      const mine = pool.find((r) => String(r._id) === String(me._id));

      const breakdown = {
        quality: me.quality,
        breadth: me.breadth,
        reliability: me.reliability,
        items: me.items,
        courses: me.courses,
        average: me.average,
        onTime: me.onTime,
      };

      let you;
      if (me.hidden) {
        you = { status: "hidden", score: me.score, tier: me.tier, breakdown };
      } else if (!me.eligible) {
        you = { status: "building", score: me.score, tier: me.tier, itemsNeeded: RULES.minItems - me.items, breakdown };
      } else {
        const ahead = pool.filter((r) => r.score > mine.score);
        const above = ahead[ahead.length - 1];
        you = {
          status: "ranked",
          rank: mine.rank,
          score: me.score,
          tier: me.tier,
          toNext: above ? round1(above.score - mine.score) : 0,
          nextRank: above ? above.rank : null,
          breakdown,
        };
      }

      const top = pool.slice(0, 10).map((r) => ({
        rank: r.rank,
        name: publicName(r.name),
        studentClass: r.studentClass,
        score: r.score,
        tier: r.tier,
        isYou: String(r._id) === String(me._id),
      }));

      return res.json({
        enabled: true,
        period,
        scope,
        className: me.studentClass || null,
        rules: RULES,
        total: pool.length,
        top,
        you,
      });
    }

    // ---------- instructors and admins ----------
    const classFilter = CLASSES.includes(req.query.class) ? req.query.class : "";
    const scoped = classFilter ? rows.filter((r) => r.studentClass === classFilter) : rows;
    const ranked = rankRows(scoped.filter((r) => r.eligible && !r.hidden));

    let mineSet = null;
    if (role === "instructor" && req.query.mine === "1") {
      const myCourses = await Course.find({ instructorId: req.user.id }).select("_id").lean();
      const ids = await Enrollment.distinct("studentId", { courseId: { $in: myCourses.map((c) => c._id) } });
      mineSet = new Set(ids.map(String));
    }
    const keep = (r) => !mineSet || mineSet.has(String(r._id));

    const shape = (r) => ({
      rank: r.rank ?? null,
      _id: r._id,
      name: r.name,
      username: r.username,
      studentClass: r.studentClass,
      score: r.score,
      tier: r.tier,
      quality: r.quality,
      breadth: r.breadth,
      reliability: r.reliability,
      items: r.items,
      courses: r.courses,
      average: r.average,
      onTime: r.onTime,
    });

    res.json({
      enabled,
      period,
      rules: RULES,
      total: ranked.length,
      rows: ranked.filter(keep).map(shape),
      unlisted: scoped
        .filter((r) => (!r.eligible || r.hidden) && keep(r))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((r) => ({ ...shape(r), reason: r.hidden ? "hidden" : "building" })),
    });
  } catch (err) {
    console.error("❌ Leaderboard failed:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// a student hides or shows themselves
router.put("/visibility", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "student") return res.status(403).json({ message: "Only students can do this" });
    const hidden = req.body.hidden === true;
    await User.updateOne({ _id: req.user.id }, { $set: { hideFromLeaderboard: hidden } });
    clearLeaderboardCache();
    res.json({ hidden });
  } catch (err) {
    console.error("❌ Leaderboard visibility failed:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;