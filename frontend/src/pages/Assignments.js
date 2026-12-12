import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import FeatureLayout from "../layouts/FeatureLayout";
import { API_URL } from "../apiConfig";

const fileHref = (p) => `${API_URL}/${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`;

const dueInfo = (due) => {
  if (!due) return { text: "No deadline", overdue: false };
  const ms = new Date(due) - new Date();
  if (ms < 0) return { text: "Past due", overdue: true };
  const days = Math.ceil(ms / 86400000);
  return { text: days <= 1 ? "Due within 24 hours" : `Due in ${days} days`, overdue: false };
};

const BADGES = {
  graded: ["Graded", "bg-green-100 text-green-800"],
  submitted: ["Submitted", "bg-blue-100 text-blue-800"],
  overdue: ["Overdue", "bg-red-100 text-red-800"],
  pending: ["Pending", "bg-yellow-100 text-yellow-800"],
};

function Assignments() {
  const token = localStorage.getItem("token");
  const [assignments, setAssignments] = useState([]);
  const [subs, setSubs] = useState({});
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [a, s] = await Promise.all([
        axios.get(`${API_URL}/api/assignments/myassignments`, { headers }),
        axios.get(`${API_URL}/api/assignments/my-submissions`, { headers }),
      ]);
      setAssignments(Array.isArray(a.data) ? a.data : []);
      const map = {};
      (s.data || []).forEach((x) => {
        map[String(x.assignmentId)] = x;
      });
      setSubs(map);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load assignments");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (id) => {
    const data = new FormData();
    data.append("answerText", answers[id] || "");
    if (files[id]) data.append("file", files[id]);
    setBusyId(id);
    try {
      await axios.post(`${API_URL}/api/assignments/${id}/submit`, data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Submitted!");
      setAnswers((p) => ({ ...p, [id]: "" }));
      setFiles((p) => ({ ...p, [id]: null }));
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <FeatureLayout>Loading assignments...</FeatureLayout>;

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">📄 My Assignments</h2>

      {assignments.length === 0 ? (
        <p className="text-gray-600">No assignments yet. Enroll in a course to see its assignments.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {assignments.map((a) => {
            const sub = subs[a._id];
            const due = dueInfo(a.dueDate);
            const status = sub ? (sub.grade != null ? "graded" : "submitted") : due.overdue ? "overdue" : "pending";
            const [label, color] = BADGES[status];

            return (
              <div key={a._id} className="bg-white p-4 rounded-xl shadow hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="text-lg font-semibold">{a.title}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${color}`}>{label}</span>
                </div>
                {a.courseId?.title && <p className="text-sm text-gray-500">Course: {a.courseId.title}</p>}
                {a.description && <p className="text-gray-700 mt-2">{a.description}</p>}
                <p className={`text-sm mt-2 ${due.overdue ? "text-red-600" : "text-gray-500"}`}>
                  {due.text}
                  {a.dueDate && ` · ${new Date(a.dueDate).toLocaleString()}`}
                </p>
                {a.filePath && (
                  <a href={fileHref(a.filePath)} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                    Assignment file
                  </a>
                )}

                {status === "graded" && (
                  <div className="mt-3 p-3 bg-green-50 rounded-lg">
                    <p className="font-semibold text-green-800">Grade: {sub.grade} / 100</p>
                    {sub.feedback && <p className="text-sm text-gray-700 mt-1">Feedback: {sub.feedback}</p>}
                  </div>
                )}

                {sub && status !== "graded" && (
                  <p className="mt-3 text-sm text-gray-600">
                    Submitted {new Date(sub.submittedAt).toLocaleString()}. You can re-submit until it is graded.
                  </p>
                )}

                {status !== "graded" && (
                  <div className="mt-3 flex flex-col gap-2">
                    <textarea
                      rows="3"
                      value={answers[a._id] || ""}
                      onChange={(e) => setAnswers({ ...answers, [a._id]: e.target.value })}
                      placeholder="Type your answer here..."
                      className="border rounded-lg p-2 w-full focus:ring-2 focus:ring-blue-400 outline-none"
                    />
                    <input
                      key={`${a._id}-${sub?.updatedAt || 0}`}
                      type="file"
                      onChange={(e) => setFiles({ ...files, [a._id]: e.target.files[0] || null })}
                      className="text-sm"
                    />
                    <button
                      onClick={() => handleSubmit(a._id)}
                      disabled={busyId === a._id}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {busyId === a._id ? "Submitting..." : sub ? "Re-submit" : "Submit assignment"}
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