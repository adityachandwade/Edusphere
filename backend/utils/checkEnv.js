module.exports = function checkEnv() {
  const prod = process.env.NODE_ENV === "production";
  const problems = [];

  if (!process.env.MONGO_URI) problems.push("MONGO_URI is missing");

  const secret = process.env.JWT_SECRET || "";
  if (!secret) {
    problems.push("JWT_SECRET is missing");
  } else if (secret.length < 32) {
    const msg =
      "JWT_SECRET is too short (use 32+ characters). Make one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"";
    if (prod) problems.push(msg);
    else console.warn(`⚠️  ${msg}`);
  }

  if (prod) {
    if (!process.env.CLIENT_URL) problems.push("CLIENT_URL is missing (your website's address)");
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      problems.push("The three CLOUDINARY_* settings are missing (uploads can't be saved without them)");
    }
  }

  if (problems.length) {
    console.error(`\n❌ Server settings problem:\n - ${problems.join("\n - ")}\n`);
    process.exit(1);
  }
};