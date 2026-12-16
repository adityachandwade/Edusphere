import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FiArrowLeft, FiPlus, FiX, FiTrash2, FiCalendar,
  FiPaperclip, FiUsers, FiFileText,
} from "react-icons/fi";
import { PageHeader, Avatar, EmptyState, userHandle } from "../components/ui";
import { API_URL, assetUrl } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

const emptyForm = { title: "", description: "", dueDate: "", file: null };

function InstructorAssignments() {
  const { courseId } = useParams();
  const confirm = useConfirm();
  const token = localStorage.getItem("token");
  const authConfig = { headers: { Authorization: `Bearer ${token}` } };

  const [courseTitle, setCourseTitle] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [submissions, setSubmissions] = useState({});
  const [edits, setEdits] = useState({});

  useEffect(() => {
    axios
      .get(`${API_URL}/api/courses/${courseId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setCourseTitle((res.data.course || res.data).title || ""))
      .catch(() => {});
  }, [courseId, token]);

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
      setShowForm(false);
      loadAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create assignment");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirm({ title: "Delete this assignment?", message: "All of its submissions will be deleted too.", confirmLabel: "Delete", danger: true }))) return;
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

  return (
    <>
      <Link
        to="/instructor/courses"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4"
      >
        <FiArrowLeft size={16} /> My courses
      </Link>

      <PageHeader
        title="Assignments"
        subtitle={courseTitle || "Create and grade work for this course."}
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <FiPlus size={16} /> New assignment
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleCreate} className="card p-5 sm:p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800">New assignment</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close form"
            >
              <FiX size={20} />
            </button>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Chapter 3 problem set"
              className="input"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Instructions</label>
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What should students do?"
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Due date (optional)</label>
            <input
              type="datetime-local"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Attachment (optional)</label>
            <input
              type="file"
              onChange={(e) => setForm({ ...form, file: e.target.files[0] || null })}
              className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          <div className="md:col-span-2 flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Creating..." : "Create assignment"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 w-1/3 bg-slate-200 rounded" />
              <div className="h-3 w-2/3 bg-slate-100 rounded mt-3" />
            </div>
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={FiFileText}
          title="No assignments yet"
          text="Create the first assignment for this course."
          action={
            !showForm && (
              <button onClick={() => setShowForm(true)} className="btn-primary">
                <FiPlus size={16} /> New assignment
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const closed = a.dueDate && new Date(a.dueDate) < new Date();
            const subs = submissions[a._id] || [];
            const gradedCount = subs.filter((s) => s.grade != null).length;

            return (
              <div key={a._id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-800">{a.title}</h3>
                      <span
                        className={`badge ${
                          closed ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {closed ? "Closed" : "Open"}
                      </span>
                    </div>
                    {a.description && (
                      <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">{a.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <FiCalendar size={14} />
                        {a.dueDate ? `Due ${new Date(a.dueDate).toLocaleString()}` : "No deadline"}
                      </span>
                      {a.filePath && (
                        <a
                          href={assetUrl(a.filePath)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline"
                        >
                          <FiPaperclip size={14} /> Attachment
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button onClick={() => toggleSubmissions(a._id)} className="btn-primary !px-3 !py-1.5">
                      <FiUsers size={14} /> {openId === a._id ? "Hide" : "Submissions"}
                    </button>
                    <button
                      onClick={() => handleDelete(a._id)}
                      className="btn-secondary !px-3 !py-1.5 !text-red-600 hover:!bg-red-50"
                      aria-label="Delete assignment"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>

                {openId === a._id && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-sm font-medium text-slate-700 mb-3">
                      {subs.length} submission{subs.length === 1 ? "" : "s"} · {gradedCount} graded
                    </p>

                    {subs.length === 0 ? (
                      <p className="text-sm text-slate-500">No one has submitted yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {subs.map((s) => {
                          const late = a.dueDate && new Date(s.submittedAt) > new Date(a.dueDate);
                          return (
                            <div key={s._id} className="rounded-xl border border-slate-200 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
                                  <Avatar name={s.studentId?.name || "?"} />
                                  <div>
                                    <p className="text-sm font-medium text-slate-800">{s.studentId?.name}</p>
                                    <p className="text-xs text-slate-500">{userHandle(s.studentId)}</p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  {late && <span className="badge bg-amber-50 text-amber-700">Late</span>}
                                  <span
                                    className={`badge ${
                                      s.grade != null ? "bg-emerald-50 text-emerald-700" : "bg-sky-50 text-sky-700"
                                    }`}
                                  >
                                    {s.grade != null ? `Graded ${s.grade}/100` : "Needs grading"}
                                  </span>
                                  <span className="text-slate-400">{new Date(s.submittedAt).toLocaleString()}</span>
                                </div>
                              </div>

                              {s.answerText && (
                                <p className="mt-3 text-sm text-slate-700 bg-slate-50 rounded-xl p-3 whitespace-pre-wrap">
                                  {s.answerText}
                                </p>
                              )}
                              {s.fileUrl && (
                                <a
                                  href={assetUrl(s.fileUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:underline"
                                >
                                  <FiPaperclip size={14} /> Submitted file
                                </a>
                              )}

                              <div className="mt-3 grid grid-cols-1 sm:grid-cols-[110px_1fr_auto] gap-2">
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  max="100"
                                  placeholder="Grade /100"
                                  value={edits[s._id]?.grade ?? s.grade ?? ""}
                                  onChange={(e) => setEdit(s._id, "grade", e.target.value)}
                                  className="input"
                                />
                                <input
                                  placeholder="Feedback for the student"
                                  value={edits[s._id]?.feedback ?? s.feedback ?? ""}
                                  onChange={(e) => setEdit(s._id, "feedback", e.target.value)}
                                  className="input"
                                />
                                <button onClick={() => handleGrade(a._id, s)} className="btn-primary">
                                  {s.grade != null ? "Update" : "Save grade"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default InstructorAssignments;