// middleware/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const CACHE_MS = 30 * 1000;
const cache = new Map(); // user id -> { user, at }

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  let decoded;
  try {
    decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  try {
    let entry = cache.get(decoded.id);
    if (!entry || Date.now() - entry.at > CACHE_MS) {
      const user = await User.findById(decoded.id).select("role passwordChangedAt").lean();
      entry = { user, at: Date.now() };
      cache.set(decoded.id, entry);
      if (cache.size > 5000) cache.clear();
    }

    const user = entry.user;
    if (!user) return res.status(401).json({ error: "This account no longer exists." });

    if (user.passwordChangedAt && decoded.iat * 1000 < new Date(user.passwordChangedAt).getTime()) {
      return res.status(401).json({ error: "Your password was changed. Please log in again." });
    }

    req.user = { ...decoded, id: String(decoded.id), role: user.role };
    next();
  } catch (err) {
    console.error("❌ Auth check failed:", err.message);
    res.status(500).json({ error: "Server error" });
  }
};

authMiddleware.clearAuthCache = (id) => cache.delete(String(id));

module.exports = authMiddleware;