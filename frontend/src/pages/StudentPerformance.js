// src/pages/StudentPerformance.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";

function StudentPerformance() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null); // currently updating submission id

  const token = localStorage.getItem("token");
  const instructorId = token ? JSON.parse(atob(token.split(".")[1])).id : null;

  // Fetch instructor courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await axios.get("http://localhost:5001/api/courses", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const instructorCourses = res.data.filter((c) => c.instructorId._id === instructorId);
        setCourses(instructorCourses);
        if (instructorCourses.length > 0) setSelectedCourse(instructorCourses[0]);
      } catch (err) {
        console.error(err);
        alert("Failed to fetch courses");
      }
    };
    fetchCourses();
  }, [token, instructorId]);

  // Fetch submissions for selected course
  useEffect(() => {
    const fetchSubmissions = async () => {
      if (!selectedCourse) return;
      try {
        setLoading(true);
        const res = await axios.get(
          `http://localhost:5001/api/submissions/course/${selectedCourse._id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setSubmissions(res.data);
      } catch (err) {
        console.error(err);
        alert("Failed to fetch submissions");
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
  }, [selectedCourse, token]);

  // Handle grade/feedback update
  const handleUpdate = async (submissionId, newGrade, newFeedback) => {
    try {
      setUpdatingId(submissionId);
      await axios.put(
        `http://localhost:5001/api/submissions/${submissionId}`,
        { grade: newGrade, feedback: newFeedback },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Grade updated successfully!");
      // Refresh submissions
      const res = await axios.get(
        `http://localhost:5001/api/submissions/course/${selectedCourse._id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSubmissions(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to update grade!");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">👨‍🎓 Student Performance</h2>

      {courses.length === 0 ? (
        <p>You don't have any courses yet.</p>
      ) : (
        <>
          {/* Course Selector */}
          <div className="mb-6">
            <label className="font-semibold mr-2">Select Course:</label>
            <select
              value={selectedCourse?._id || ""}
              onChange={(e) =>
                setSelectedCourse(courses.find((c) => c._id === e.target.value))
              }
              className="border rounded-lg p-2"
            >
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.title}
                </option>
              ))}
            </select>
          </div>

          {/* Submissions / Performance */}
          {loading ? (
            <p>Loading submissions...</p>
          ) : submissions.length === 0 ? (
            <p>No submissions for this course yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {submissions.map((sub) => (
                <div
                  key={sub._id}
                  className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow duration-200"
                >
                  <h3 className="text-lg font-semibold">{sub.studentId.name}</h3>
                  <p className="text-sm text-gray-500 mb-2">{sub.studentId.email}</p>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-700">{sub.assignmentId.title}</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={sub.grade ?? ""}
                        onChange={(e) => {
                          const value = e.target.value ? parseInt(e.target.value) : null;
                          setSubmissions((prev) =>
                            prev.map((s) =>
                              s._id === sub._id ? { ...s, grade: value } : s
                            )
                          );
                        }}
                        className="border rounded-lg p-1 w-16 text-center"
                      />
                    </div>

                    <textarea
                      placeholder="Feedback (optional)"
                      value={sub.feedback || ""}
                      onChange={(e) =>
                        setSubmissions((prev) =>
                          prev.map((s) =>
                            s._id === sub._id ? { ...s, feedback: e.target.value } : s
                          )
                        )
                      }
                      className="border rounded-lg p-2 w-full focus:ring-2 focus:ring-blue-400 outline-none"
                    />

                    <button
                      onClick={() =>
                        handleUpdate(sub._id, sub.grade, sub.feedback)
                      }
                      disabled={updatingId === sub._id}
                      className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      {updatingId === sub._id ? "Updating..." : "Save"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </FeatureLayout>
  );
}

export default StudentPerformance;
