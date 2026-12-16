import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiBookOpen, FiLayers, FiFileText, FiTrendingUp, FiClock, FiAlertCircle, FiCheckCircle, FiChevronRight,
} from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard, ProgressRing } from "./ui";
import { API_URL } from "../apiConfig";
import RankCard from "./RankCard";

const dueChip = (due) => {
  const hours = (new Date(due) - new Date()) / 36e5;
  if (hours < 24) {
    return { text: hours < 1 ? "Under 1 hour" : `${Math.ceil(hours)}h left`, tone: "bg-rose-50 text-rose-700", bar: "bg-rose-500" };
  }
  const days = Math.ceil(hours / 24);
  return {
    text: `${days} day${days === 1 ? "" : "s"} left`,
    tone: days <= 3 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600",
    bar: days <= 3 ? "bg-amber-400" : "bg-slate-300",
  };
};

function StudentDashboard() {
  const { userName } = useContext(AuthContext);
  const [stats, setStats] = useState({ courses: 0, assignments: 0, todo: 0 });
  const [upcoming, setUpcoming] = useState([]);
  const [overdue, setOverdue] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const get = (p) => axios.get(`${API_URL}${p}`, { headers });

      const [e, a, s] = await Promise.allSettled([
        get("/api/enrollments/my-courses"),
        get("/api/assignments/myassignments"),
        get("/api/assignments/my-submissions"),
      ]);
      if (a.status === "rejected") toast.error("Failed to load dashboard data");

      const list = (r) => (r.status === "fulfilled" && Array.isArray(r.value.data) ? r.value.data : []);
      const enrolled = list(e);
      const assignments = list(a);
      const submittedIds = new Set(list(s).map((x) => String(x.assignmentId)));

      const open = assignments.filter((x) => !submittedIds.has(String(x._id)));
      const now = new Date();

      setStats({ courses: enrolled.length, assignments: assignments.length, todo: open.length });
      setOverdue(open.filter((x) => x.dueDate && new Date(x.dueDate) < now).length);
      setUpcoming(
        open
          .filter((x) => x.dueDate && new Date(x.dueDate) >= now)
          .sort((x, y) => new Date(x.dueDate) - new Date(y.dueDate))
          .slice(0, 4)
      );
      setLoading(false);
    };
    load();
  }, []);

  const firstName = (userName || "Student").split(" ")[0];
  const done = stats.assignments - stats.todo;
  const pct = stats.assignments ? Math.round((done / stats.assignments) * 100) : 0;

  const bannerText = loading
    ? "Loading your day..."
    : stats.assignments === 0
    ? "Browse a course to get started."
    : stats.todo === 0
    ? "You're all caught up. Nice work!"
    : `You have ${stats.todo} task${stats.todo === 1 ? "" : "s"} to finish.`;

  return (
    <div className="space-y-5 sm:space-y-6">
      <WelcomeBanner name={firstName} text={bannerText}>
        {!loading && stats.assignments > 0 && (
          <div className="text-center shrink-0">
            <ProgressRing value={pct} size={84}>
              <span className="font-display text-lg font-bold">{pct}%</span>
            </ProgressRing>
            <p className="mt-1 text-[11px] text-indigo-100">tasks done</p>
          </div>
        )}
      </WelcomeBanner>

      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Courses" value={stats.courses} icon={FiLayers} tone="indigo" loading={loading} />
        <StatCard label="Assignments" value={stats.assignments} icon={FiFileText} tone="green" loading={loading} />
        <StatCard label="To do" value={stats.todo} icon={FiClock} tone="amber" loading={loading} />
      </div>
      <RankCard />

      <div className="card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-slate-900">Due soon</h3>
            <p className="text-xs text-slate-500">Deadlines you haven't submitted yet</p>
          </div>
          <Link to="/assignments" className="text-sm font-semibold text-indigo-600 hover:underline whitespace-nowrap">
            View all
          </Link>
        </div>

        {overdue > 0 && (
          <Link
            to="/assignments"
            className="flex items-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 mb-3 text-sm font-medium text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <FiAlertCircle size={16} className="shrink-0" />
            You have {overdue} overdue assignment{overdue === 1 ? "" : "s"}
          </Link>
        )}

        {loading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 rounded-2xl bg-slate-100" />
            ))}
          </div>
        ) : upcoming.length === 0 ? (
          <div className="py-8 text-center">
            <span className="mx-auto grid place-items-center w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500">
              <FiCheckCircle size={26} />
            </span>
            <p className="mt-3 text-sm text-slate-500">You're all caught up. Nothing due soon.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((a) => {
              const chip = dueChip(a.dueDate);
              return (
                <li key={a._id}>
                  <Link
                    to="/assignments"
                    className="flex items-center gap-3 rounded-2xl border border-slate-200/80 pl-0 pr-3 py-0 overflow-hidden hover:border-indigo-200 hover:bg-indigo-50/30 active:scale-[0.99] transition-all"
                  >
                    <span className={`self-stretch w-1.5 shrink-0 ${chip.bar}`} />
                    <span className="min-w-0 flex-1 py-3">
                      <span className="block text-sm font-semibold text-slate-800 truncate">{a.title}</span>
                      <span className="block text-xs text-slate-500 truncate">{a.courseId?.title}</span>
                    </span>
                    <span className={`badge whitespace-nowrap ${chip.tone}`}>{chip.text}</span>
                    <FiChevronRight className="text-slate-300 shrink-0" size={18} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <h3 className="font-bold text-slate-900 mb-3">Jump to</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <DashboardCard title="Browse courses" description="Find new courses and enroll." route="/courses" icon={FiBookOpen} tone="indigo" />
          <DashboardCard title="My enrollments" description="Open the courses you've joined." route="/my-enrollments" icon={FiLayers} tone="violet" count={stats.courses} />
          <DashboardCard title="Assignments" description="Deadlines, submissions and grades." route="/assignments" icon={FiFileText} tone="green" count={stats.assignments} />
          <DashboardCard title="My performance" description="Your grades and progress." route="/performance" icon={FiTrendingUp} tone="amber" />
        </div>
      </div>
    </div>
  );
}

export default StudentDashboard;