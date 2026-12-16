const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "main", unique: true },
    centreName: { type: String, default: "EduSphere", trim: true, maxlength: 60 },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: {
      type: String,
      default: "We're doing some maintenance and will be back shortly.",
      maxlength: 300,
    },
    allowRegistration: { type: Boolean, default: true },
    pauseQuizzes: { type: Boolean, default: false },
    pauseSubmissions: { type: Boolean, default: false },
    leaderboardEnabled: { type: Boolean, default: true },
    announcementEnabled: { type: Boolean, default: false },
    announcementText: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);