const express = require("express");
const router = express.Router();
const Settings = require("../models/Settings");
const User = require("../models/User");
const AdminLog = require("../models/AdminLog");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings, clearSettingsCache } = require("../utils/settings");

const BOOLEANS = ["maintenanceMode", "allowRegistration", "pauseQuizzes", "pauseSubmissions", "announcementEnabled","leaderboardEnabled"];
const STRINGS = { centreName: 60, maintenanceMessage: 300, announcementText: 300 };
const EDITABLE = [...BOOLEANS, ...Object.keys(STRINGS)];
const SUPER_ONLY = ["maintenanceMode", "maintenanceMessage"];

const LABELS = {
  maintenanceMode: "maintenance mode",
  allowRegistration: "student registration",
  pauseQuizzes: "quiz pause",
  pauseSubmissions: "assignment submission pause",
  announcementEnabled: "announcement banner",
 leaderboardEnabled: "leaderboard",
};

const requireAdmin = (req, res, next) =>
  req.user.role === "admin" ? next() : res.status(403).json({ message: "Unauthorized" });

const pick = (obj) => Object.fromEntries(EDITABLE.map((k) => [k, obj[k]]));

const toBool = (v) => (typeof v === "boolean" ? v : v === "true" ? true : v === "false" ? false : undefined);

// Public: needed by the login page, the maintenance screen and the banner
router.get("/public", async (req, res) => {
  try {
    res.json(pick(await getSettings()));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.get("/", authMiddleware, requireAdmin, async (req, res) => {
  try {
    res.json(pick(await getSettings()));
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

router.put("/", authMiddleware, requireAdmin, async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const update = {};

    for (const k of BOOLEANS) {
      const b = toBool(body[k]);
      if (b !== undefined) update[k] = b;
    }
    for (const [k, max] of Object.entries(STRINGS)) {
      if (typeof body[k] === "string") {
        const v = body[k].trim();
        if (k === "centreName" && !v) return res.status(400).json({ message: "Centre name can't be empty" });
        if (v.length > max) return res.status(400).json({ message: `That text is too long (max ${max} characters)` });
        update[k] = v;
      }
    }

    if (Object.keys(update).length === 0) {
      console.warn("⚠️  Settings update had nothing usable. Received:", JSON.stringify(body));
      return res.status(400).json({ message: "Nothing to update" });
    }

    if (
      Object.keys(update).some((k) => SUPER_ONLY.includes(k)) &&
      !(await User.exists({ _id: req.user.id, role: "admin", isSuperAdmin: true }))
    ) {
      return res.status(403).json({ message: "Only the super admin can use the emergency stop" });
    }

    await getSettings(); // makes sure the document exists
    const doc = await Settings.findOneAndUpdate({ key: "main" }, { $set: update }, { new: true }).lean();
    clearSettingsCache();

    Object.keys(update).forEach((k) => {
      AdminLog.create({
        adminId: req.user.id,
        action: LABELS[k] ? `Turned ${update[k] ? "on" : "off"} ${LABELS[k]}` : "Updated a setting",
        target: LABELS[k] ? "System settings" : k,
      }).catch(() => {});
    });

    res.json(pick(doc));
  } catch (err) {
    console.error("❌ Settings update failed:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;