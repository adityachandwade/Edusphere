import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FiUsers, FiBookOpen, FiLayers, FiShield, FiSettings, FiUserCheck, FiActivity,
} from "react-icons/fi";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard, Avatar } from "./ui";
import { API_URL } from "../apiConfig";

const axisTick = { fontSize: 12, fill: "#64748b" };

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
};

const ChartCard = ({ title, subtitle, children, className = "" }) => (
  <div className={`card p-5 ${className}`}>
    <h3 className="font-semibold text-slate-800">{title}</h3>
    {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    <div className="mt-4">{children}</div>
  </div>
);

const NoData = ({ text }) => (
  <div className="h-[220px] grid place-items-center text-sm text-slate-400 text-center px-6">{text}</div>
);

function AdminDashboard() {
  const { userName } = useContext(AuthContext);
  const [stats, setStats] = useState({
    students: 0, instructors: 0, admins: 0, courses: 0, enrollments: 0,
    signups: [], topCourses: [],
  });
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const [s, a] = await Promise.allSettled([
        axios.get(`${API_URL}/api/admin/stats`, { headers }),
        axios.get(`${API_URL}/api/admin/activity`, { headers }),
      ]);
      if (s.status === "fulfilled") setStats(s.value.data);
      else toast.error("Failed to fetch stats");
      if (a.status === "fulfilled") setActivity(a.value.data);
      setLoading(false);
    };
    load();
  }, []);

  const totalUsers = stats.students + stats.instructors + stats.admins;
  const roleData = [
    { name: "Students", value: stats.students, color: "#6366f1" },
    { name: "Instructors", value: stats.instructors, color: "#f59e0b" },
    { name: "Admins", value: stats.admins, color: "#f43f5e" },
  ];
  const topData = stats.topCourses.map((c) => ({
    ...c,
    title: c.title.length > 18 ? `${c.title.slice(0, 17)}…` : c.title,
  }));
  const hasSignups = stats.signups.some((s) => s.users > 0);

  return (
    <div className="space-y-6">
      <WelcomeBanner name={(userName || "Admin").split(" ")[0]} text="Overview of everything happening on EduSphere." />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Students" value={stats.students} icon={FiUsers} tone="indigo" loading={loading} />
        <StatCard label="Instructors" value={stats.instructors} icon={FiUserCheck} tone="amber" loading={loading} />
        <StatCard label="Admins" value={stats.admins} icon={FiShield} tone="rose" loading={loading} />
        <StatCard label="Courses" value={stats.courses} icon={FiBookOpen} tone="green" loading={loading} />
        <StatCard label="Enrollments" value={stats.enrollments} icon={FiLayers} tone="violet" loading={loading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard title="New users" subtitle="Sign-ups over the last 6 months" className="lg:col-span-2">
          {loading ? (
            <div className="h-[220px] rounded-xl bg-slate-100 animate-pulse" />
          ) : !hasSignups ? (
            <NoData text="No sign-ups in the last 6 months yet." />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={stats.signups} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="signupFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={axisTick} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                <Tooltip />
                <Area type="monotone" dataKey="users" name="New users" stroke="#6366f1" strokeWidth={2} fill="url(#signupFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Users by role" subtitle={`${totalUsers} total`}>
          {loading ? (
            <div className="h-[220px] rounded-xl bg-slate-100 animate-pulse" />
          ) : totalUsers === 0 ? (
            <NoData text="No users yet." />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={roleData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={70} paddingAngle={3}>
                    {roleData.map((r) => (
                      <Cell key={r.name} fill={r.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <ul className="mt-3 space-y-1.5">
                {roleData.map((r) => (
                  <li key={r.name} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.color }} />
                      {r.name}
                    </span>
                    <span className="font-semibold text-slate-800">{r.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="Most popular courses" subtitle="By number of enrollments">
          {loading ? (
            <div className="h-[220px] rounded-xl bg-slate-100 animate-pulse" />
          ) : topData.length === 0 ? (
            <NoData text="No enrollments yet. Popular courses will appear here." />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topData} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                <YAxis type="category" dataKey="title" width={110} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip cursor={{ fill: "#f1f5f9" }} />
                <Bar dataKey="count" name="Enrollments" fill="#6366f1" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Recent activity" subtitle="Latest admin actions">
          {activity.length === 0 ? (
            <div className="h-[220px] grid place-items-center text-center px-6">
              <div>
                <FiActivity className="mx-auto text-slate-300" size={28} />
                <p className="mt-2 text-sm text-slate-400">
                  Actions like adding or deleting users will show up here.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {activity.map((log) => (
                <li key={log._id} className="flex items-start gap-3">
                  <Avatar name={log.adminId?.name || "A"} className="w-8 h-8 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">{log.adminId?.name || "An admin"}</span> {log.action.toLowerCase()}
                    </p>
                    {log.target && <p className="text-xs text-slate-500 truncate">{log.target}</p>}
                  </div>
                  <span className="text-xs text-slate-400 whitespace-nowrap">{timeAgo(log.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DashboardCard
          title="Manage users"
          description="View, add or remove students, instructors and admins."
          route="/manage-users"
          icon={FiUsers}
          count={loading ? undefined : totalUsers}
        />
        <DashboardCard
          title="System settings"
          description="Configure the platform."
          route="/system-settings"
          icon={FiSettings}
        />
      </div>
    </div>
  );
}

export default AdminDashboard;