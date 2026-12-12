import { API_URL } from "../apiConfig";
// src/components/Assignments.js
import React, { useEffect, useState, useContext } from "react";
import axios from "axios";
import FeatureLayout from "../layouts/FeatureLayout";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

function Assignments() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [answerText, setAnswerText] = useState({});
  const [uploading, setUploading] = useState(null);
  const [submissions, setSubmissions] = useState({});

  useEffect(() => {
    const fetchAssignments = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          alert("You are not logged in!");
          setLoading(false);
          return;
        }

        // ✅ call the new endpoint
        const endpoint = `${API_URL}/api/assignments/myassignments`;
        console.log("Fetching assignments from:", endpoint);

        const res = await axios.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = Array.isArray(res.data) ? res.data : [];
        console.log("Assignments received:", data);

        setAssignments(data);

        // Map student submissions if any
        const submissionMap = {};
        data.forEach((assignment) => {
          if (assignment.submissions) {
            const studentSub = assignment.submissions.find(
              (s) => s.studentId === user?._id
            );
            if (studentSub) submissionMap[assignment._id] = studentSub;
          }
        });
        setSubmissions(submissionMap);
      } catch (err) {
        console.error("Error fetching assignments:", err);
        alert("Failed to load assignments.");
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, [user]);

  const handleSubmit = async (assignmentId) => {
    try {
      setUploading(assignmentId);
      const token = localStorage.getItem("token");

      await axios.post(
        `${API_URL}/api/assignments/${assignmentId}/submit`,
        { answerText: answerText[assignmentId] || "" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      alert("✅ Assignment submitted!");
      setSubmissions((prev) => ({ ...prev, [assignmentId]: true }));
      setAnswerText((prev) => ({ ...prev, [assignmentId]: "" }));
    } catch (err) {
      console.error("Error submitting assignment:", err);
      alert("Submission failed!");
    } finally {
      setUploading(null);
    }
  };

  if (loading) {
    return <FeatureLayout>Loading assignments...</FeatureLayout>;
  }

  return (
    <FeatureLayout>
      <button
        onClick={() => navigate(-1)}
        className="mb-4 px-4 py-2 bg-gray-300 hover:bg-gray-400 rounded-lg"
      >
        ⬅ Back
      </button>

      <h2 className="text-2xl font-bold mb-4">📄 Assignments</h2>

      {assignments.length === 0 ? (
        <p>No assignments available.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assignments.map((a) => {
            const submitted = submissions[a._id];
            return (
              <div
                key={a._id}
                className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow duration-200 transform hover:-translate-y-1 hover:scale-105"
              >
                <h3 className="text-lg font-semibold">{a.title}</h3>
                {a.courseId?.title && (
                  <p className="text-sm text-gray-500 mb-1">
                    Course: {a.courseId.title}
                  </p>
                )}
                <p className="text-gray-700 mt-1">{a.description}</p>
                <p className="text-sm text-gray-500 mt-1">
                  Deadline:{" "}
                  {new Date(a.dueDate || a.deadline).toLocaleDateString()}
                </p>

                {submitted ? (
                  <p className="mt-3 text-green-600 font-semibold">✅ Submitted</p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2">
                    <textarea
                      rows="3"
                      value={answerText[a._id] || ""}
                      onChange={(e) =>
                        setAnswerText({ ...answerText, [a._id]: e.target.value })
                      }
                      placeholder="Type your answer here..."
                      className="border rounded-lg p-2 w-full focus:ring-2 focus:ring-blue-400 outline-none"
                    />
                    <button
                      onClick={() => handleSubmit(a._id)}
                      disabled={uploading === a._id}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {uploading === a._id ? "Submitting..." : "Submit Assignment"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </FeatureLayout>
  );
}

export default Assignments;
