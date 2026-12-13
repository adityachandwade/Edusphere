const Settings = require("../models/Settings");

let cache = null;
let cachedAt = 0;
const TTL_MS = 15 * 1000;

async function getSettings() {
  if (cache && Date.now() - cachedAt < TTL_MS) return cache;

  let doc;
  try {
    doc = await Settings.findOneAndUpdate(
      { key: "main" },
      { $setOnInsert: { key: "main" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();
  } catch (err) {
    // two requests created it at the same moment
    if (err.code !== 11000) throw err;
    doc = await Settings.findOne({ key: "main" }).lean();
  }

  cache = doc;
  cachedAt = Date.now();
  return doc;
}

const clearSettingsCache = () => {
  cache = null;
};

module.exports = { getSettings, clearSettingsCache };