const express = require("express");
const router = express.Router();
const Settings = require("../models/Settings");
const AdminLog = require("../models/AdminLog");
const authMiddleware = require("../middleware/authMiddleware");
const { getSettings, clearSettingsCache } = require("../utils/settings");

const BOOLEANS = ["maintenanceMode", "allowRegistration", "pauseQuizzes", "pauseSubmissions", "announcementEnabled"];
const STRINGS = { centreName: 60, maintenanceMessage: 300, announcementText: 300 };
const EDITABLE = [...BOOLEANS, ...Object.keys(STRINGS)];

const LABELS = {
  maintenanceMode: "maintenance mode",
  allowRegistration: "student registration",
  pauseQuizzes: "quiz pause",
  pauseSubmissions: "assignment submission pause",
  announcementEnabled: "announcement banner",
};

const requireAdmin = (req, res, next) =>
  req.user.role === "admin" ? next() : res.status(403).json({ message: "Unauthorized" });

const pick = (obj) => Object.fromEntries(EDITABLE.map((k) => [k, obj[k]]));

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
    const update = {};

    for (const k of BOOLEANS) {
      if (typeof req.body[k] === "boolean") update[k] = req.body[k];
    }
    for (const [k, max] of Object.entries(STRINGS)) {
      if (typeof req.body[k] === "string") {
        const v = req.body[k].trim();
        if (k === "centreName" && !v) return res.status(400).json({ message: "Centre name can't be empty" });
        if (v.length > max) return res.status(400).json({ message: `${k} is too long (max ${max})` });
        update[k] = v;
      }
    }
    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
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
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;