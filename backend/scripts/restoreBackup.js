require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const MODELS = {
  users: "User", courses: "Course", enrollments: "Enrollment", assignments: "Assignment",
  submissions: "Submission", quizzes: "Quiz", quizresults: "QuizResult",
  materials: "Material", settings: "Settings", adminlogs: "AdminLog",
};
Object.values(MODELS).forEach((m) => require(`../models/${m}`));

const { EJSON } = mongoose.mongo.BSON;
const file = process.argv[2];
const uri = process.env.RESTORE_MONGO_URI;

if (!file || !uri) {
  console.log("Usage: node scripts/restoreBackup.js <backup-file.json> --yes\nand set RESTORE_MONGO_URI in backend/.env to the database to restore INTO.");
  process.exit(1);
}
if (!process.argv.includes("--yes")) {
  console.log("This REPLACES the data in the database at RESTORE_MONGO_URI with the backup.\nRun again with --yes to continue.");
  process.exit(0);
}

(async () => {
  const backup = EJSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  if (backup.app !== "EduSphere") throw new Error("That doesn't look like an EduSphere backup file.");

  await mongoose.connect(uri);
  for (const [key, modelName] of Object.entries(MODELS)) {
    const docs = backup.data[key] || [];
    const Model = mongoose.model(modelName);
    await Model.collection.deleteMany({});
    if (docs.length) await Model.collection.insertMany(docs);
    console.log(`Restored ${docs.length} ${key}`);
  }
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  console.log("Done.");
  process.exit(0);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});