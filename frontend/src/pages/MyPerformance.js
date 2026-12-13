import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiAward, FiCheckCircle, FiSend, FiTarget, FiTrendingUp } from "react-icons/fi";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from "recharts";
import { PageHeader, StatCard, EmptyState } from "../components/ui";
import { API_URL } from "../apiConfig";

const axisTick = { fontSize: 12, fill: "#64748b" };
const barColor = (g) => (g >= 75 ? "#10b981" : g >= 50 ? "#f59e0b" : "#f43f5e");
const gradeChip = (g) =>
  g >= 75 ? "bg-emerald-50 text-emerald-700" : g >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";

function MyPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/assignments/my-performance`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setData(res.data);
      } catch (err) {
        toast.error("Failed to load your performance");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!data || data.perCourse.length === 0) {
    return (
      <>
        <PageHeader title="My performance" subtitle="Your grades and progress across all courses." />
        <EmptyState
          icon={FiTrendingUp}
          title="Nothing to show yet"
          text="Enroll in a course and complete some assignments to see your progress here."
          action={<Link to="/courses" className="btn-primary">Browse courses</Link>}
        />
      </>
    );
  }

  const completion = data.totalAssignments
    ? Math.round((data.submitted / data.totalAssignments) * 100)
    : 0;

  const chartData = data.perCourse
    .filter((c) => c.average != null)
    .map((c) => ({
      name: c.title.length > 16 ? `${c.title.slice(0, 15)}…` : c.title,
      average: c.average,
    }));

  return (
    <>
      <PageHeader title="My performance" subtitle="Your grades and progress across all courses." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Average grade"
          value={data.overallAverage != null ? `${data.overallAverage}%` : "—"}
          icon={FiAward}
          tone="violet"
        />
        <StatCard label="Graded" value={data.graded} icon={FiCheckCircle} tone="green" />
        <StatCard label="Submitted" value={data.submitted} icon={FiSend} tone="sky" />
        <StatCard label="Completion" value={`${completion}%`} icon={FiTarget} tone="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3">
          <h3 className="font-semibold text-slate-800">Average grade by course</h3>
          <p className="text-xs text-slate-500 mt-0.5">Green 75+, amber 50–74, red below 50</p>
          <div className="mt-4">
            {chartData.length === 0 ? (
              <div className="h-[240px] grid place-items-center text-sm text-slate-400 text-center px-6">
                Grades will appear here once your instructors grade your work.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axisTick} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={axisTick} />
                  <Tooltip cursor={{ fill: "#f1f5f9" }} />
                  <Bar dataKey="average" name="Average grade" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {chartData.map((c) => (
                      <Cell key={c.name} fill={barColor(c.average)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-800">Recent grades</h3>
          <p className="text-xs text-slate-500 mt-0.5">Your latest graded work</p>
          {data.recentGrades.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">Nothing graded yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.recentGrades.map((g, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className={`badge shrink-0 !text-sm !px-2.5 !py-1 ${gradeChip(g.grade)}`}>{g.grade}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{g.assignmentTitle}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {g.courseTitle} · {new Date(g.gradedAt).toLocaleDateString()}
                    </p>
                    {g.feedback && <p className="text-xs text-slate-600 mt-1 line-clamp-2">"{g.feedback}"</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card p-5 mt-4">
        <h3 className="font-semibold text-slate-800 mb-4">Progress by course</h3>
        <div className="space-y-5">
          {data.perCourse.map((c) => {
            const pct = c.total ? Math.round((c.submitted / c.total) * 100) : 0;
            return (
              <div key={String(c.courseId)}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800 truncate">{c.title}</p>
                  {c.average != null ? (
                    <span className={`badge ${gradeChip(c.average)}`}>Avg {c.average}%</span>
                  ) : (
                    <span className="badge bg-slate-100 text-slate-500">No grades yet</span>
                  )}
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {c.submitted} of {c.total} assignment{c.total === 1 ? "" : "s"} submitted · {c.graded} graded
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default MyPerformance;