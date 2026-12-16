const jwt = require("jsonwebtoken");
const { getSettings } = require("../utils/settings");

const ALWAYS_ALLOWED = ["/api/settings/public", "/api/users/login", "/api/health","/api/users/recover-admin-password"];

module.exports = async function maintenanceGuard(req, res, next) {
  try {
    if (req.method === "OPTIONS") return next();

    const settings = await getSettings();
    if (!settings.maintenanceMode) return next();

    const url = req.originalUrl.split("?")[0];
    if (ALWAYS_ALLOWED.includes(url)) return next();

    const header = req.headers.authorization || "";
    if (header.startsWith("Bearer ")) {
      try {
        const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
        if (decoded.role === "admin") return next();
      } catch (e) {
        // invalid token: fall through to 503
      }
    }

    return res.status(503).json({ maintenance: true, error: settings.maintenanceMessage });
  } catch (err) {
    console.error("maintenanceGuard error:", err.message);
    next();
  }
};