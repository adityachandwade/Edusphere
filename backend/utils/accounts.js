const CLASSES = [
  "Class 10",
  "Class 11 PCB",
  "Class 11 PCM",
  "Class 11 PCMB",
  "Class 12 PCB",
  "Class 12 PCM",
  "Class 12 PCMB",
];
const SUBJECTS = ["Mathematics", "Physics", "Chemistry", "Biology", "Other"];
const USERNAME_RE = /^[a-z0-9][a-z0-9._]{2,19}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normalizeUsername = (v) => String(v || "").trim().toLowerCase();
const duplicateField = (err) => Object.keys(err?.keyPattern || {})[0] || null;

module.exports = { CLASSES, SUBJECTS, USERNAME_RE, EMAIL_RE, normalizeUsername, duplicateField };