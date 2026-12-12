import { API_URL } from "../apiConfig";
import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";
import { Link } from "react-router-dom";

function Courses() {
  const [courses, setCourses] = useState([]); // Always an array
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);

  // ✅ Fetch All Courses (from backend `/api/courses/my`)
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_URL}/api/courses`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        console.log("Courses fetched:", res.data);

        // ✅ Ensure we always have an array
        setCourses(Array.isArray(res.data) ? res.data : res.data.courses || []);

      } catch (err) {
        console.error("Error fetching courses:", err);
        setCourses([]); // ✅ Prevents crash
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  // ✅ Enroll Student
  const handleEnroll = async (courseId) => {
    try {
      setEnrolling(courseId);
      const token = localStorage.getItem("token");

      await axios.post(
        `${API_URL}/api/enrollments/courses/${courseId}/enroll`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("✅ Enrolled successfully!");
      // Optional: Re-fetch courses if UI needs to update
    } catch (err) {
      console.error("Enrollment error:", err);
      alert(err.response?.data?.message || "Enrollment failed");
    } finally {
      setEnrolling(null);
    }
  };

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">📚 Available Courses</h2>

      {/* ✅ Loading State */}
      {loading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <p>No courses available right now.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course._id}
              className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow duration-200"
            >
              {/* Thumbnail */}
              <img
                src={course.thumbnail || "https://via.placeholder.com/150"}
                alt={course.title}
                className="w-full h-40 object-cover rounded-lg mb-3"
              />

              {/* Title */}
              <h3 className="text-lg font-semibold">{course.title}</h3>

              {/* Description */}
              <p className="text-gray-700 mt-1 line-clamp-3">
                {course.description}
              </p>

              {/* Instructor */}
              <p className="text-sm text-gray-500 mt-1">
                Instructor: {course.instructorId?.name || "Unknown"}
              </p>

              <div className="flex items-center gap-3 mt-3">
                <Link
                  to={`/course/${course._id}`}
                  className="text-blue-600 hover:underline"
                >
                  View Details →
                </Link>

                <button
                  onClick={() => handleEnroll(course._id)}
                  disabled={enrolling === course._id}
                  className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {enrolling === course._id ? "Enrolling..." : "Enroll"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </FeatureLayout>
  );
}

export default Courses;
