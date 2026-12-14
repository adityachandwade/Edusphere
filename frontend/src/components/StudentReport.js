
import React from "react";
import { FiAward, FiHelpCircle, FiTarget, FiAlertCircle, FiTrendingUp } from "react-icons/fi";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { StatCard, EmptyState } from "./ui";

const axisTick = { fontSize: 12, fill: "#64748b" };

export const chip = (v) =>
  v == null
    ? "bg-slate-100 text-slate-500"
    : v >= 75
    ? "bg-emerald-50 text-emerald-700"
    : v >= 50
    ? "bg-amber-50 text-amber-700"
    : "bg-rose-50 text-rose-700";

const pctText = (v) => (v != null ? `${v}%` : "—");

export default function StudentReport({ data, emptyTitle, emptyText, emptyAction }) {
  if (!data || data.perCourse.length === 0) {
    return <EmptyState icon={FiTrendingUp} title={emptyTitle} text={emptyText} action={emptyAction} />;
  }

  const chartData = data.perCourse
    .filter((c) => c.average != null || c.quizAverage != null)
    .map((c) => ({
      name: c.title.length > 14 ? `${c.title.slice(0, 13)}…` : c.title,
      Assignments: c.average,
      Quizzes: c.quizAverage,
    }));

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Assignment average" value={pctText(data.overallAverage)} icon={FiAward} tone="violet" />
        <StatCard label="Quiz average" value={pctText(data.quizAverage)} icon={FiHelpCircle} tone="sky" />
        <StatCard label="Completion" value={`${data.completion}%`} icon={FiTarget} tone="amber" />
        <StatCard
          label="Overdue, not submitted"
          value={data.missing}
          icon={FiAlertCircle}
          tone={data.missing > 0 ? "rose" : "green"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3">
          <h3 className="font-semibold text-slate-800">Average by course</h3>
          <p className="text-xs text-slate-500 mt-0.5">Assignment grades and quiz scores, out of 100</p>
          <div className="mt-4">
            {chartData.length === 0 ? (
              <div className="h-[240px] grid place-items-center text-sm text-slate-400 text-center px-6">
                Grades and quiz scores will appear here once there are some.
              </div>
            ) : (
              <div className="overflow-x-auto -mx-2 px-2">
                <div style={{ minWidth: Math.max(300, chartData.length * 96) }}>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axisTick} />
                      <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={axisTick} />
                      <Tooltip cursor={{ fill: "#f1f5f9" }} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Assignments" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="Quizzes" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-800">Recent grades</h3>
          <p className="text-xs text-slate-500 mt-0.5">Latest graded assignments</p>
          {data.recentGrades.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">Nothing graded yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.recentGrades.map((g, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className={`badge shrink-0 !text-sm !px-2.5 !py-1 ${chip(g.grade)}`}>{g.grade}</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mt-4">
        <div className="card p-5 lg:col-span-3">
          <h3 className="font-semibold text-slate-800 mb-4">Progress by course</h3>
          <div className="space-y-5">
            {data.perCourse.map((c) => {
              const pct = c.total ? Math.round((c.submitted / c.total) * 100) : 0;
              return (
                <div key={String(c.courseId)}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-800 truncate">{c.title}</p>
                    <div className="flex gap-2">
                      <span className={`badge ${chip(c.average)}`}>Assignments {pctText(c.average)}</span>
                      <span className={`badge ${chip(c.quizAverage)}`}>Quizzes {pctText(c.quizAverage)}</span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {c.submitted} of {c.total} assignment{c.total === 1 ? "" : "s"} submitted · {c.graded} graded ·{" "}
                    {c.quizzesTaken} of {c.quizzesTotal} quiz{c.quizzesTotal === 1 ? "" : "zes"} taken
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-slate-800">Recent quizzes</h3>
          <p className="text-xs text-slate-500 mt-0.5">Latest quiz attempts</p>
          {data.recentQuizzes.length === 0 ? (
            <p className="mt-6 text-sm text-slate-400">No quizzes taken yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.recentQuizzes.map((q, i) => {
                const pct = q.total ? Math.round((q.score / q.total) * 100) : 0;
                return (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{q.quizTitle}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {q.courseTitle} · {new Date(q.takenAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`badge shrink-0 ${chip(pct)}`}>
                      {q.score}/{q.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
