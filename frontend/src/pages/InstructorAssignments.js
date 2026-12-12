import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import FeatureLayout from "../layouts/FeatureLayout";
import { API_URL } from "../apiConfig";

const emptyForm = { title: "", description: "", dueDate: "", file: null };
const fileHref = (p) => `${API_URL}/${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`;

function InstructorAssignments() {
  const { courseId } = useParams();
  const token = localStorage.getItem("token");
  const authConfig = { headers: { Authorization: `Bearer ${token}` } };

  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [submissions, setSubmissions] = useState({});
  const [edits, setEdits] = useState({});

  const loadAssignments = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/assignments/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAssignments(res.data);
    } catch (err) {
      toast.error("Failed to load assignments");
    } finally {
      setLoading(false);
    }
  }, [courseId, token]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const loadSubmissions = async (id) => {
    try {
      const res = await axios.get(`${API_URL}/api/assignments/${id}/submissions`, authConfig);
      setSubmissions((p) => ({ ...p, [id]: res.data }));
    } catch (err) {
      toast.error("Failed to load submissions");
    }
  };

  const toggleSubmissions = async (id) => {
    if (openId === id) return setOpenId(null);
    setOpenId(id);
    await loadSubmissions(id);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const formEl = e.target;
    setSaving(true);
    try {
      const data = new FormData();
      data.append("title", form.title);
      data.append("description", form.description);
      if (form.dueDate) data.append("dueDate", form.dueDate);
      if (form.file) data.append("file", form.file);
      await axios.post(`${API_URL}/api/assignments/${courseId}`, data, authConfig);
      toast.success("Assignment created");
      setForm(emptyForm);
      formEl.reset();
      loadAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create assignment");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this assignment and all its submissions?")) return;
    try {
      await axios.delete(`${API_URL}/api/assignments/${id}`, authConfig);
      toast.success("Assignment deleted");
      if (openId === id) setOpenId(null);
      loadAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  const setEdit = (id, field, value) =>
    setEdits((p) => ({ ...p, [id]: { ...p[id], [field]: value } }));

  const handleGrade = async (assignmentId, sub) => {
    const e = edits[sub._id] || {};
    const grade = e.grade ?? sub.grade ?? "";
    const feedback = e.feedback ?? sub.feedback ?? "";
    if (grade === "" || Number(grade) < 0 || Number(grade) > 100) {
      return toast.error("Enter a grade from 0 to 100");
    }
    try {
      await axios.put(
        `${API_URL}/api/submissions/${sub._id}`,
        { grade: Number(grade), feedback },
        authConfig
      );
      toast.success("Grade saved");
      setEdits((p) => ({ ...p, [sub._id]: undefined }));
      loadSubmissions(assignmentId);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save grade");
    }
  };

  if (loading) return <FeatureLayout>Loading assignments...</FeatureLayout>;

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">📄 Assignments</h2>

      {/* Create form */}
      <form onSubmit={handleCreate} className="bg-blue-50 p-4 rounded-xl mb-6 space-y-3">
        <h3 className="font-semibold">New assignment</h3>
        <input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Title"
          className="w-full p-2 border rounded"
        />
        <textarea
          rows="3"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Instructions"
          className="w-full p-2 border rounded"
        />
        <div className="flex flex-wrap gap-3">
          <input
            type="datetime-local"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className="p-2 border rounded"
          />
          <input
            type="file"
            onChange={(e) => setForm({ ...form, file: e.target.files[0] || null })}
            className="p-2"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create assignment"}
        </button>
      </form>

      {/* List */}
      {assignments.length === 0 ? (
        <p className="text-gray-600">No assignments yet for this course.</p>
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const overdue = a.dueDate && new Date(a.dueDate) < new Date();
            const subs = submissions[a._id] || [];
            return (
              <div key={a._id} className="border rounded-xl p-4 bg-white shadow-sm">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{a.title}</h3>
                    {a.description && <p className="text-gray-600">{a.description}</p>}
                    <p className="text-sm text-gray-500 mt-1">
                      {a.dueDate ? `Due ${new Date(a.dueDate).toLocaleString()}` : "No deadline"}
                      {overdue && (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs">
                          Closed
                        </span>
                      )}
                    </p>
                    {a.filePath && (
                      <a href={fileHref(a.filePath)} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                        Attached file
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => toggleSubmissions(a._id)} className="px-3 py-1 bg-indigo-600 text-white rounded-lg">
                      {openId === a._id ? "Hide submissions" : "Submissions"}
                    </button>
                    <button onClick={() => handleDelete(a._id)} className="px-3 py-1 bg-red-600 text-white rounded-lg">
                      Delete
                    </button>
                  </div>
                </div>

                {openId === a._id && (
                  <div className="mt-4 space-y-3">
                    {subs.length === 0 ? (
                      <p className="text-gray-500 text-sm">No submissions yet.</p>
                    ) : (
                      subs.map((s) => (
                        <div key={s._id} className="bg-gray-50 p-3 rounded-lg">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">
                              {s.studentId?.name} <span className="text-gray-500">({s.studentId?.email})</span>
                            </span>
                            <span className="text-gray-500">{new Date(s.submittedAt).toLocaleString()}</span>
                          </div>
                          {a.dueDate && new Date(s.submittedAt) > new Date(a.dueDate) && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800">Late</span>
                          )}
                          {s.answerText && <p className="mt-2 whitespace-pre-wrap">{s.answerText}</p>}
                          {s.fileUrl && (
                            <a href={fileHref(s.fileUrl)} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                              Submitted file
                            </a>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2 items-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Grade /100"
                              value={edits[s._id]?.grade ?? s.grade ?? ""}
                              onChange={(e) => setEdit(s._id, "grade", e.target.value)}
                              className="w-28 p-2 border rounded"
                            />
                            <input
                              placeholder="Feedback"
                              value={edits[s._id]?.feedback ?? s.feedback ?? ""}
                              onChange={(e) => setEdit(s._id, "feedback", e.target.value)}
                              className="flex-1 min-w-[160px] p-2 border rounded"
                            />
                            <button onClick={() => handleGrade(a._id, s)} className="px-3 py-2 bg-green-600 text-white rounded-lg">
                              {s.grade != null ? "Update" : "Save grade"}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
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

export default InstructorAssignments;