const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { EMAIL_RE } = require("./accounts");

module.exports = async function ensureSuperAdmin() {
  try {
    const email = String(process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD || "";
    const resetTo = process.env.SUPER_ADMIN_RESET_PASSWORD || "";

    const sa = await User.findOne({ isSuperAdmin: true }).select("+resetMarker");

    if (!sa) {
      if (!EMAIL_RE.test(email) || password.length < 8) {
        console.warn(
          "⚠️  There is no super admin yet. Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (8+ characters) and restart."
        );
        return;
      }
      const hash = await bcrypt.hash(password, 10);
      const existing = await User.findOne({ email });
      if (existing) {
        existing.role = "admin";
        existing.isSuperAdmin = true;
        existing.password = hash;
        existing.mustChangePassword = false;
        await existing.save();
      } else {
        await User.create({ name: "Super Admin", email, password: hash, role: "admin", isSuperAdmin: true });
      }
      console.log(`✅ Super admin ready: ${email}`);
      return;
    }

    if (resetTo) {
      if (resetTo.length < 8) {
        console.warn("⚠️  SUPER_ADMIN_RESET_PASSWORD must be at least 8 characters. Ignored.");
        return;
      }
      const marker = crypto.createHash("sha256").update(resetTo).digest("hex");
      if (sa.resetMarker !== marker) {
        sa.password = await bcrypt.hash(resetTo, 10);
        sa.resetMarker = marker;
        sa.mustChangePassword = true;
        sa.passwordChangedAt = new Date();
        await sa.save();
        console.log("🔑 The super admin password was reset. Remove SUPER_ADMIN_RESET_PASSWORD from the settings now.");
      }
    }
  } catch (err) {
    console.error("❌ Super admin setup failed:", err.message);
  }
};