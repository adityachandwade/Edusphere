const CLASSES = ["Class 10", "Class 12 Science", "Class 12 Commerce", "Class 12 Arts", "Other"];
const USERNAME_RE = /^[a-z0-9][a-z0-9._]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normalizeUsername = (v) => String(v || "").trim().toLowerCase();
const duplicateField = (err) => Object.keys(err?.keyPattern || {})[0] || null;

module.exports = { CLASSES, USERNAME_RE, EMAIL_RE, normalizeUsername, duplicateField };