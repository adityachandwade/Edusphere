


const mongoose = require("mongoose");


const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "instructor", "student"], default: "student" },
    profilePic: { type: String },
    mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true }
);



module.exports = mongoose.model("User", userSchema);
