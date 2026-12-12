import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import FeatureLayout from "../layouts/FeatureLayout";
import { API_URL, assetUrl } from "../apiConfig";

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const headers = authHeaders();
        const [all, mine] = await Promise.all([
          axios.get(`${API_URL}/api/courses`, { headers }),
          axios.get(`${API_URL}/api/enrollments/my-courses`, { headers }),
        ]);
        const allCourses = Array.isArray(all.data) ? all.data : all.data.courses || [];
        const enrolledIds = new Set(
          (mine.data || []).map((e) => String(e.courseId?._id || e.courseId))
        );
        setCourses(allCourses.filter((c) => !enrolledIds.has(String(c._id))));
      } catch (err) {
        console.error("Error loading courses:", err);
        toast.error("Failed to load courses");
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleEnroll = async (courseId) => {
    try {
      setEnrolling(courseId);
      await axios.post(
        `${API_URL}/api/enrollments/courses/${courseId}/enroll`,
        {},
        { headers: authHeaders() }
      );
      toast.success("Enrolled! Find it under My Enrollments.");
      setCourses((prev) => prev.filter((c) => c._id !== courseId));
    } catch (err) {
      toast.error(err.response?.data?.message || "Enrollment failed");
      // already enrolled: it shouldn't be listed here anyway
      if (err.response?.status === 400) {
        setCourses((prev) => prev.filter((c) => c._id !== courseId));
      }
    } finally {
      setEnrolling(null);
    }
  };

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">📚 Available Courses</h2>

      {loading ? (
        <p>Loading courses...</p>
      ) : courses.length === 0 ? (
        <p className="text-gray-600">
          No new courses to join right now. See the ones you've joined in{" "}
          <Link to="/my-enrollments" className="text-blue-600 hover:underline">
            My Enrollments
          </Link>
          .
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div key={course._id} className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow duration-200">
              <img
                src={assetUrl(course.thumbnail) || "/images/courses.png"}
                alt={course.title}
                className="w-full h-40 object-cover rounded-lg mb-3"
              />
              <h3 className="text-lg font-semibold">{course.title}</h3>
              <p className="text-gray-700 mt-1 line-clamp-3">{course.description}</p>
              <p className="text-sm text-gray-500 mt-1">
                Instructor: {course.instructorId?.name || "Unknown"}
              </p>
              <div className="flex items-center gap-3 mt-3">
                <Link to={`/courses/${course._id}`} className="text-blue-600 hover:underline">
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