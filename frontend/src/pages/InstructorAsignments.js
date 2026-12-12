import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";

function InstructorAssignments({ courseId }) {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`http://localhost:5000/api/assignments/${courseId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAssignments(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, [courseId]);

  if (loading) return <FeatureLayout>Loading assignments...</FeatureLayout>;

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">📄 Instructor Assignments</h2>
      {assignments.length === 0 ? (
        <p>No assignments created for this course.</p>
      ) : (
        <div className="space-y-6">
          {assignments.map((a) => (
            <div
              key={a._id}
              className="border p-4 rounded-lg shadow bg-white"
            >
              <h3 className="text-lg font-semibold">{a.title}</h3>
              <p className="text-gray-600">{a.description}</p>
              <p className="text-sm text-gray-500">
                Deadline: {new Date(a.deadline).toLocaleDateString()}
              </p>
              <p className="mt-2 text-gray-700">
                {/* Placeholder: link to view student submissions */}
                <a
                  href={`/submissions/${a._id}`}
                  className="text-blue-600 hover:underline"
                >
                  View Submissions →
                </a>
              </p>
            </div>
          ))}
        </div>
      )}
    </FeatureLayout>
  );
}

export default InstructorAssignments;
