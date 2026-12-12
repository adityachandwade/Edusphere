import { API_URL } from "../apiConfig";
import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";

function EnrolledStudents() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEnrollments = async () => {
      try {
        const token = localStorage.getItem("token");

        // ✅ This endpoint already filters by instructor
        const enrollRes = await axios.get(
          `${API_URL}/api/enrollments/instructor`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setEnrollments(enrollRes.data); // already populated with studentId & courseId
      } catch (err) {
        console.error("Error fetching enrollments:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchEnrollments();
  }, []);

  const handleRemove = async (enrollmentId) => {
    if (!window.confirm("Remove this student from the course?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `${API_URL}/api/enrollments/instructor/${enrollmentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // Remove from UI
      setEnrollments((prev) => prev.filter((en) => en._id !== enrollmentId));
    } catch (err) {
      console.error("Error removing student:", err);
      alert("Failed to remove student");
    }
  };


  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">🎓 Enrolled Students</h2>
      {loading ? (
        <p>Loading students...</p>
      ) : enrollments.length === 0 ? (
        <p>No students enrolled in your courses yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border rounded-lg shadow">
            <thead>
              <tr className="bg-gray-100 text-left">
                <th className="p-3 border-b">Student Name</th>
                <th className="p-3 border-b">Email</th>
                <th className="p-3 border-b">Course</th>
                <th className="p-3 border-b">Enrollment Date</th>
                <th className="p-3 border-b">Action</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((e) => (
                <tr key={e._id} className="hover:bg-gray-50">
                  <td className="p-3 border-b">{e.studentId?.name}</td>
                  <td className="p-3 border-b">{e.studentId?.email}</td>
                  <td className="p-3 border-b">{e.courseId?.title}</td>
                  <td className="p-3 border-b">
                    {new Date(e.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-3 border-b">
                    <button
                      onClick={() => handleRemove(e._id)}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FeatureLayout>
  );
}

export default EnrolledStudents;
