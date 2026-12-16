const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    username: { type: String, trim: true, lowercase: true }, // students and instructors
    email: { type: String, trim: true, lowercase: true }, // admins
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "instructor", "student"], default: "student" },
    isSuperAdmin: { type: Boolean, default: false },
    studentClass: { type: String, default: "" },
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: { type: Date },
    hideFromLeaderboard: { type: Boolean, default: false },
    recoveryHashes: { type: [String], select: false, default: [] },
    resetMarker: { type: String, select: false },
    profilePic: { type: String },
  },
  { timestamps: true }
);

// unique only when the field actually exists
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: "string" } } });
// at most one super admin
userSchema.index({ isSuperAdmin: 1 }, { unique: true, partialFilterExpression: { isSuperAdmin: true } });

module.exports = mongoose.model("User", userSchema);