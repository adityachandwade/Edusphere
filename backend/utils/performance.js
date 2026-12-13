// utils/performance.js
const Enrollment = require("../models/Enrollment");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Quiz = require("../models/Quiz");
const QuizResult = require("../models/QuizResult");
const Course = require("../models/Course");

const avgOf = (nums) =>
  nums.length ? Math.round(nums.reduce((sum, n) => sum + n, 0) / nums.length) : null;

const groupBy = (arr, keyFn) => {
  const map = new Map();
  arr.forEach((item) => {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  });
  return map;
};

const byDateDesc = (field) => (a, b) => new Date(b[field]) - new Date(a[field]);

// ---------- students ----------
async function loadStudentData(studentIds, allowedCourseIds) {
  const enrollQuery = { studentId: { $in: studentIds } };
  if (allowedCourseIds) enrollQuery.courseId = { $in: allowedCourseIds };
  const enrollments = (
    await Enrollment.find(enrollQuery).populate("courseId", "title").lean()
  ).filter((e) => e.courseId);

  const courseMap = new Map();
  enrollments.forEach((e) => courseMap.set(String(e.courseId._id), e.courseId));
  const courseObjIds = [...courseMap.values()].map((c) => c._id);

  const [assignments, quizzes] = await Promise.all([
    Assignment.find({ courseId: { $in: courseObjIds } }).lean(),
    Quiz.find({ courseId: { $in: courseObjIds } }).select("title courseId").lean(),
  ]);
  const [subs, results] = await Promise.all([
    Submission.find({
      studentId: { $in: studentIds },
      assignmentId: { $in: assignments.map((a) => a._id) },
    }).lean(),
    QuizResult.find({
      studentId: { $in: studentIds },
      quizId: { $in: quizzes.map((q) => q._id) },
    }).lean(),
  ]);

  return {
    enrollmentsByStudent: groupBy(enrollments, (e) => String(e.studentId)),
    assignmentsByCourse: groupBy(assignments, (a) => String(a.courseId)),
    quizzesByCourse: groupBy(quizzes, (q) => String(q.courseId)),
    subByStudentAssignment: new Map(subs.map((s) => [`${s.studentId}:${s.assignmentId}`, s])),
    resultByStudentQuiz: new Map(results.map((r) => [`${r.studentId}:${r.quizId}`, r])),
  };
}

function computeForStudent(studentId, data) {
  const sid = String(studentId);
  const now = new Date();
  const enrolls = data.enrollmentsByStudent.get(sid) || [];

  const allGrades = [];
  const allQuizPcts = [];
  const recentGrades = [];
  const recentQuizzes = [];
  let totalAssignments = 0, submitted = 0, late = 0, missing = 0, totalQuizzes = 0, quizzesTaken = 0;

  const perCourse = enrolls.map((e) => {
    const course = e.courseId;
    const cid = String(course._id);
    const assignments = data.assignmentsByCourse.get(cid) || [];
    const quizzes = data.quizzesByCourse.get(cid) || [];

    const grades = [];
    let courseSubmitted = 0;
    assignments.forEach((a) => {
      const sub = data.subByStudentAssignment.get(`${sid}:${a._id}`);
      if (sub) {
        courseSubmitted += 1;
        if (a.dueDate && new Date(sub.submittedAt) > new Date(a.dueDate)) late += 1;
        if (sub.grade != null) {
          grades.push(sub.grade);
          recentGrades.push({
            assignmentTitle: a.title,
            courseTitle: course.title,
            grade: sub.grade,
            feedback: sub.feedback,
            gradedAt: sub.updatedAt || sub.submittedAt,
          });
        }
      } else if (a.dueDate && new Date(a.dueDate) < now) {
        missing += 1;
      }
    });

    const quizPcts = [];
    let courseTaken = 0;
    quizzes.forEach((q) => {
      const r = data.resultByStudentQuiz.get(`${sid}:${q._id}`);
      if (r) {
        courseTaken += 1;
        quizPcts.push(r.total ? (r.score / r.total) * 100 : 0);
        recentQuizzes.push({
          quizTitle: q.title,
          courseTitle: course.title,
          score: r.score,
          total: r.total,
          takenAt: r.submittedAt,
        });
      }
    });

    totalAssignments += assignments.length;
    submitted += courseSubmitted;
    totalQuizzes += quizzes.length;
    quizzesTaken += courseTaken;
    allGrades.push(...grades);
    allQuizPcts.push(...quizPcts);

    return {
      courseId: course._id,
      title: course.title,
      total: assignments.length,
      submitted: courseSubmitted,
      graded: grades.length,
      average: avgOf(grades),
      quizzesTotal: quizzes.length,
      quizzesTaken: courseTaken,
      quizAverage: avgOf(quizPcts),
    };
  });

  return {
    overallAverage: avgOf(allGrades),
    quizAverage: avgOf(allQuizPcts),
    totalAssignments,
    submitted,
    graded: allGrades.length,
    late,
    missing,
    totalQuizzes,
    quizzesTaken,
    completion: totalAssignments ? Math.round((submitted / totalAssignments) * 100) : 0,
    perCourse,
    recentGrades: recentGrades.sort(byDateDesc("gradedAt")).slice(0, 6),
    recentQuizzes: recentQuizzes.sort(byDateDesc("takenAt")).slice(0, 6),
  };
}

// allowedCourseIds: limit to these courses (used for instructors), or null for everything
async function studentReport(studentId, allowedCourseIds = null) {
  const data = await loadStudentData([studentId], allowedCourseIds);
  return computeForStudent(studentId, data);
}

async function studentSummaries(studentIds, allowedCourseIds = null) {
  const out = new Map();
  if (studentIds.length === 0) return out;
  const data = await loadStudentData(studentIds, allowedCourseIds);
  studentIds.forEach((id) => {
    const r = computeForStudent(id, data);
    out.set(String(id), {
      courses: r.perCourse.length,
      overallAverage: r.overallAverage,
      quizAverage: r.quizAverage,
      completion: r.completion,
      missing: r.missing,
    });
  });
  return out;
}

// ---------- instructors ----------
async function instructorSummaries(instructorIds) {
  const out = new Map();
  if (instructorIds.length === 0) return out;

  const courses = await Course.find({ instructorId: { $in: instructorIds } })
    .select("title instructorId")
    .lean();
  const courseIds = courses.map((c) => c._id);

  const [enrollments, assignments, quizzes] = await Promise.all([
    Enrollment.find({ courseId: { $in: courseIds } }).select("courseId studentId").lean(),
    Assignment.find({ courseId: { $in: courseIds } }).select("courseId").lean(),
    Quiz.find({ courseId: { $in: courseIds } }).select("courseId").lean(),
  ]);
  const [subs, results] = await Promise.all([
    Submission.find({ assignmentId: { $in: assignments.map((a) => a._id) } })
      .select("assignmentId grade")
      .lean(),
    QuizResult.find({ quizId: { $in: quizzes.map((q) => q._id) } })
      .select("quizId score total")
      .lean(),
  ]);

  const coursesByInstructor = groupBy(courses, (c) => String(c.instructorId));
  const enrollByCourse = groupBy(enrollments, (e) => String(e.courseId));
  const assignmentsByCourse = groupBy(assignments, (a) => String(a.courseId));
  const quizzesByCourse = groupBy(quizzes, (q) => String(q.courseId));
  const subsByAssignment = groupBy(subs, (s) => String(s.assignmentId));
  const resultsByQuiz = groupBy(results, (r) => String(r.quizId));

  instructorIds.forEach((iid) => {
    const myCourses = coursesByInstructor.get(String(iid)) || [];
    const studentSet = new Set();
    const totals = { assignments: 0, submissions: 0, graded: 0, pending: 0, quizzes: 0, quizAttempts: 0 };
    const allGrades = [];
    const allQuizPcts = [];

    const perCourse = myCourses.map((c) => {
      const cid = String(c._id);
      const enrolls = enrollByCourse.get(cid) || [];
      enrolls.forEach((e) => studentSet.add(String(e.studentId)));

      const as = assignmentsByCourse.get(cid) || [];
      const courseSubs = as.flatMap((a) => subsByAssignment.get(String(a._id)) || []);
      const grades = courseSubs.filter((s) => s.grade != null).map((s) => s.grade);

      const qs = quizzesByCourse.get(cid) || [];
      const courseResults = qs.flatMap((q) => resultsByQuiz.get(String(q._id)) || []);
      const pcts = courseResults.map((r) => (r.total ? (r.score / r.total) * 100 : 0));

      totals.assignments += as.length;
      totals.submissions += courseSubs.length;
      totals.graded += grades.length;
      totals.pending += courseSubs.length - grades.length;
      totals.quizzes += qs.length;
      totals.quizAttempts += courseResults.length;
      allGrades.push(...grades);
      allQuizPcts.push(...pcts);

      return {
        courseId: c._id,
        title: c.title,
        students: enrolls.length,
        assignments: as.length,
        submissions: courseSubs.length,
        graded: grades.length,
        pending: courseSubs.length - grades.length,
        averageGrade: avgOf(grades),
        quizzes: qs.length,
        quizAttempts: courseResults.length,
        quizAverage: avgOf(pcts),
      };
    });

    out.set(String(iid), {
      courses: myCourses.length,
      students: studentSet.size,
      ...totals,
      averageGrade: avgOf(allGrades),
      quizAverage: avgOf(allQuizPcts),
      perCourse,
    });
  });

  return out;
}

module.exports = { studentReport, studentSummaries, instructorSummaries };