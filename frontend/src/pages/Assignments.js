import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FiClock, FiSend, FiCheckCircle, FiAward, FiCalendar,
  FiPaperclip, FiFileText, FiChevronDown,
} from "react-icons/fi";
import { PageHeader, StatCard, EmptyState } from "../components/ui";
import { API_URL, assetUrl } from "../apiConfig";

const STATUS = {
  graded: { label: "Graded", badge: "bg-emerald-50 text-emerald-700", bar: "border-l-emerald-500" },
  submitted: { label: "Submitted", badge: "bg-sky-50 text-sky-700", bar: "border-l-sky-500" },
  overdue: { label: "Overdue", badge: "bg-rose-50 text-rose-700", bar: "border-l-rose-500" },
  pending: { label: "To do", badge: "bg-amber-50 text-amber-700", bar: "border-l-amber-500" },
};

const TABS = [
  { key: "all", label: "All" },
  { key: "todo", label: "To do" },
  { key: "submitted", label: "Submitted" },
  { key: "graded", label: "Graded" },
];

const statusOf = (a, sub) => {
  if (sub) return sub.grade != null ? "graded" : "submitted";
  return a.dueDate && new Date(a.dueDate) < new Date() ? "overdue" : "pending";
};

const dueInfo = (due) => {
  if (!due) return "No deadline";
  const ms = new Date(due) - new Date();
  if (ms < 0) return `Was due ${new Date(due).toLocaleDateString()}`;
  const days = Math.ceil(ms / 86400000);
  return days <= 1 ? "Due within 24 hours" : `Due in ${days} days`;
};

const gradeTone = (g) =>
  g >= 75 ? "bg-emerald-50 text-emerald-800" : g >= 50 ? "bg-amber-50 text-amber-800" : "bg-rose-50 text-rose-800";

function Assignments() {
  const token = localStorage.getItem("token");
  const [assignments, setAssignments] = useState([]);
  const [subs, setSubs] = useState({});
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [filter, setFilter] = useState("all");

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
      setOpenId(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed");
    } finally {
      setBusyId(null);
    }
  };

  const rows = useMemo(
    () => assignments.map((a) => ({ a, sub: subs[a._id], status: statusOf(a, subs[a._id]) })),
    [assignments, subs]
  );

  const stats = useMemo(() => {
    const graded = rows.filter((r) => r.status === "graded");
    return {
      todo: rows.filter((r) => r.status === "pending" || r.status === "overdue").length,
      submitted: rows.filter((r) => r.status === "submitted").length,
      graded: graded.length,
      avg: graded.length
        ? Math.round(graded.reduce((sum, r) => sum + r.sub.grade, 0) / graded.length)
        : null,
    };
  }, [rows]);

  const tabCount = { all: rows.length, todo: stats.todo, submitted: stats.submitted, graded: stats.graded };

  const visible = rows.filter(
    (r) =>
      filter === "all" ||
      (filter === "todo" ? r.status === "pending" || r.status === "overdue" : r.status === filter)
  );

  return (
    <>
      <PageHeader title="Assignments" subtitle="Track deadlines, hand in your work and see your grades." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="To do" value={stats.todo} icon={FiClock} tone="amber" loading={loading} />
        <StatCard label="Submitted" value={stats.submitted} icon={FiSend} tone="sky" loading={loading} />
        <StatCard label="Graded" value={stats.graded} icon={FiCheckCircle} tone="green" loading={loading} />
        <StatCard
          label="Average grade"
          value={stats.avg != null ? `${stats.avg}%` : "—"}
          icon={FiAward}
          tone="violet"
          loading={loading}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === t.key
                ? "bg-indigo-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}{" "}
            <span className={filter === t.key ? "text-indigo-200" : "text-slate-400"}>{tabCount[t.key]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 w-1/3 bg-slate-200 rounded" />
              <div className="h-3 w-2/3 bg-slate-100 rounded mt-3" />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FiFileText}
          title={rows.length === 0 ? "No assignments yet" : "Nothing in this tab"}
          text={
            rows.length === 0
              ? "Assignments from your enrolled courses will show up here."
              : "Try another filter."
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map(({ a, sub, status }) => {
            const st = STATUS[status];
            const open = openId === a._id;
            return (
              <div key={a._id} className={`card border-l-4 ${st.bar} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-slate-800">{a.title}</h3>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                    </div>
                    {a.courseId?.title && <p className="text-sm text-slate-500 mt-0.5">{a.courseId.title}</p>}
                  </div>
                  <p
                    className={`inline-flex items-center gap-1.5 text-sm ${
                      status === "overdue" ? "text-rose-600 font-medium" : "text-slate-500"
                    }`}
                  >
                    <FiCalendar size={14} /> {dueInfo(a.dueDate)}
                  </p>
                </div>

                {a.description && <p className="text-sm text-slate-600 mt-3 whitespace-pre-line">{a.description}</p>}

                {a.filePath && (
                  <a
                    href={assetUrl(a.filePath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:underline"
                  >
                    <FiPaperclip size={14} /> Assignment file
                  </a>
                )}

                {status === "graded" && (
                  <div className={`mt-4 rounded-xl p-4 ${gradeTone(sub.grade)}`}>
                    <p className="font-semibold">Grade: {sub.grade} / 100</p>
                    {sub.feedback && <p className="text-sm mt-1">Feedback: {sub.feedback}</p>}
                  </div>
                )}

                {sub && status !== "graded" && (
                  <p className="mt-3 text-sm text-slate-500">
                    Submitted {new Date(sub.submittedAt).toLocaleString()} · you can update it until it's graded.
                  </p>
                )}

                {status !== "graded" && (
                  <div className="mt-4">
                    <button
                      onClick={() => setOpenId(open ? null : a._id)}
                      className="btn-secondary !px-3 !py-1.5"
                    >
                      {sub ? "Update submission" : "Submit work"}
                      <FiChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>

                    {open && (
                      <div className="mt-3 space-y-3">
                        <textarea
                          rows="4"
                          value={answers[a._id] || ""}
                          onChange={(e) => setAnswers({ ...answers, [a._id]: e.target.value })}
                          placeholder="Type your answer here..."
                          className="input"
                        />
                        <input
                          key={`${a._id}-${sub?.updatedAt || 0}`}
                          type="file"
                          onChange={(e) => setFiles({ ...files, [a._id]: e.target.files[0] || null })}
                          className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                        />
                        <button
                          onClick={() => handleSubmit(a._id)}
                          disabled={busyId === a._id}
                          className="btn-primary"
                        >
                          {busyId === a._id ? "Submitting..." : sub ? "Save changes" : "Submit assignment"}
                        </button>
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

export default Assignments;