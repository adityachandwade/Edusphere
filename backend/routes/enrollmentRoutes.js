const express = require("express");
const router = express.Router();
const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const authMiddleware = require("../middleware/authMiddleware");

// ✅ ENROLL IN A COURSE (Matches frontend: /api/courses/:courseId/enroll)
router.post("/courses/:courseId/enroll", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ msg: "Course not found" });

    // Prevent duplicate enrollment
    const existing = await Enrollment.findOne({ studentId, courseId });
    if (existing) return res.status(400).json({ msg: "Already enrolled" });

    const newEnrollment = new Enrollment({ studentId, courseId });
    await newEnrollment.save();

    res.status(201).json({ msg: "Successfully enrolled", enrollment: newEnrollment });
  } catch (err) {
    console.error("Error enrolling course:", err);
    res.status(500).json({ msg: "Server error while enrolling" });
  }
});

// ✅ Other routes remain same but add `/courses` prefix for consistency if needed



// ============================
// ✅ GET LOGGED-IN STUDENT COURSES (full details for dashboard)
// ============================
router.get("/my-courses", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;

    const enrollments = await Enrollment.find({ studentId })
      .populate("courseId")
      .populate("studentId", "name email");

    if (!enrollments || enrollments.length === 0) {
      return res.json([]); 
    }

    res.json(enrollments);
  } catch (err) {
    console.error("Error fetching /my-courses:", err);
    res.status(500).json({ msg: "Server error while fetching enrollments" });
  }
});

// ============================
// ✅ GET ONLY COURSE LIST (for MyEnrollments.js frontend)
// ============================
router.get("/my", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;

    const enrollments = await Enrollment.find({ studentId }).populate("courseId");

    if (!enrollments || enrollments.length === 0) {
      return res.status(404).json({ msg: "No enrollments found" });
    }

    const courses = enrollments.map((enroll) => enroll.courseId);
    res.json(courses);
  } catch (err) {
    console.error("Error fetching /my:", err);
    res.status(500).json({ msg: "Server error while fetching enrollments" });
  }
});

// ============================
// ✅ UNENROLL FROM COURSE
// ============================
router.delete("/:courseId/unenroll", authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;
    const { courseId } = req.params;

    const enrollment = await Enrollment.findOneAndDelete({ studentId, courseId });

    if (!enrollment) {
      return res.status(404).json({ msg: "No enrollment found for this course" });
    }

    res.json({ msg: "Successfully unenrolled" });
  } catch (err) {
    console.error("Error during unenroll:", err);
    res.status(500).json({ msg: "Server error while unenrolling" });
  }
});

// ============================
// ✅ GET ALL ENROLLMENTS FOR INSTRUCTOR'S COURSES
// ============================
router.get("/instructor", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can access this" });
    }

    const instructorCourses = await Course.find({ instructorId: req.user.id }).select("_id title");
    const courseIds = instructorCourses.map((c) => c._id);

    const enrollments = await Enrollment.find({ courseId: { $in: courseIds } })
      .populate("studentId", "name email")
      .populate("courseId", "title");

    res.json(enrollments);
  } catch (err) {
    console.error("Error fetching instructor enrollments:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ============================
// ✅ REMOVE STUDENT FROM COURSE (Instructor)
// ============================
router.delete("/instructor/:enrollmentId", authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== "instructor") {
      return res.status(403).json({ message: "Only instructors can remove students" });
    }

    const enrollment = await Enrollment.findById(req.params.enrollmentId).populate("courseId");
    if (!enrollment) return res.status(404).json({ message: "Enrollment not found" });

    if (String(enrollment.courseId.instructorId) !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to remove this student" });
    }

    await enrollment.deleteOne();
    res.json({ message: "Student removed successfully" });
  } catch (err) {
    console.error("Error deleting enrollment:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
