import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiBookOpen, FiLayers, FiFileText, FiTrendingUp, FiClock, FiAlertCircle, FiCheckCircle,
} from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard } from "./ui";
import { API_URL } from "../apiConfig";

const dueChip = (due) => {
  const hours = (new Date(due) - new Date()) / 36e5;
  if (hours < 24) {
    return { text: hours < 1 ? "Due in under 1 hour" : `Due in ${Math.ceil(hours)}h`, tone: "bg-rose-50 text-rose-700" };
  }
  const days = Math.ceil(hours / 24);
  return {
    text: `Due in ${days} day${days === 1 ? "" : "s"}`,
    tone: days <= 3 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600",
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

  return (
    <div className="space-y-6">
      <WelcomeBanner
        name={`${userName || "Student"} 🎓`}
        text="Pick up where you left off: browse courses, hand in assignments and check your grades."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Enrolled courses" value={stats.courses} icon={FiLayers} tone="indigo" loading={loading} />
        <StatCard label="Assignments" value={stats.assignments} icon={FiFileText} tone="green" loading={loading} />
        <StatCard label="Still to do" value={stats.todo} icon={FiClock} tone="amber" loading={loading} />
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-slate-800">Due soon</h3>
            <p className="text-xs text-slate-500">Upcoming deadlines you haven't submitted yet</p>
          </div>
          <Link to="/assignments" className="text-sm font-medium text-indigo-600 hover:underline">
            View all
          </Link>
        </div>

        {overdue > 0 && (
          <Link
            to="/assignments"
            className="flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 mb-3 text-sm font-medium text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <FiAlertCircle size={16} />
            You have {overdue} overdue assignment{overdue === 1 ? "" : "s"}
          </Link>
        )}

        {loading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : upcoming.length === 0 ? (
          <div className="py-8 text-center">
            <FiCheckCircle className="mx-auto text-emerald-400" size={28} />
            <p className="mt-2 text-sm text-slate-500">You're all caught up. Nothing due soon.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((a) => {
              const chip = dueChip(a.dueDate);
              return (
                <li key={a._id}>
                  <Link
                    to="/assignments"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500 truncate">{a.courseId?.title}</p>
                    </div>
                    <span className={`badge whitespace-nowrap ${chip.tone}`}>{chip.text}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard title="Browse courses" description="Find new courses and enroll." route="/courses" icon={FiBookOpen} />
        <DashboardCard title="My enrollments" description="Open the courses you've joined." route="/my-enrollments" icon={FiLayers} count={stats.courses} />
        <DashboardCard title="Assignments" description="Deadlines, submissions and grades." route="/assignments" icon={FiFileText} count={stats.assignments} />
        <DashboardCard title="My performance" description="Your grades and progress." route="/performance" icon={FiTrendingUp} />
      </div>
    </div>
  );
}

export default StudentDashboard;