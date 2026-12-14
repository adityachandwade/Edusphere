const User = require("../models/User");

module.exports = async function fixUserIndexes() {
  try {
    let indexes = [];
    try {
      indexes = await User.collection.indexes();
    } catch (e) {
      // the collection doesn't exist yet
    }
    const oldEmail = indexes.find((i) => i.name === "email_1" && !i.partialFilterExpression);
    if (oldEmail) {
      await User.collection.dropIndex("email_1");
      console.log("🔧 Replaced the old email index");
    }
    await User.syncIndexes();
  } catch (err) {
    console.error("❌ Could not update the user indexes:", err.message);
  }
};