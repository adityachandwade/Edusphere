import { API_URL } from "../apiConfig";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

function MyEnrollments() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_URL}/api/enrollments/my-courses`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setCourses(res.data);
      } catch (err) {
        // ✅ 404 → no enrollments
        if (err.response && err.response.status === 404) {
          toast.info("You are not enrolled in any courses yet.");
          setCourses([]); // show empty UI instead of crashing
        } else {
          toast.error("Failed to load your courses.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50 text-gray-600 text-lg">
        Loading your courses...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">My Enrolled Courses</h2>

      {courses.length === 0 ? (
        <div className="text-center mt-12 text-gray-600 text-lg">
          You haven’t enrolled in any courses yet.
          <br />
          <a href="/courses" className="text-indigo-600 hover:underline font-medium">
            Browse available courses →
          </a>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {courses.map((enroll) => {
            const course = enroll.courseId || enroll; // supports both formats
            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl shadow p-4 hover:shadow-lg transition"
              >
                <img
                  src={
                    course.thumbnail
                      ? `${API_URL}/${course.thumbnail}`
                      : "/images/courses.png" // fallback
                  }
                  alt={course.title}
                  className="rounded-xl w-full h-40 object-cover mb-4"
                />
                <h3 className="font-semibold text-lg text-gray-800">{course.title}</h3>
                <p className="text-gray-500 text-sm mb-2 line-clamp-2">
                  {course.description}
                </p>
                <a
                  href={`/courses/${course._id}`}
                  className="text-indigo-600 font-medium hover:underline"
                >
                  View course →
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyEnrollments;
