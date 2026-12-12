import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiUsers, FiBookOpen, FiLayers, FiShield, FiSettings, FiUserCheck } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard } from "./ui";
import { API_URL } from "../apiConfig";

function AdminDashboard() {
  const { userName } = useContext(AuthContext);
  const [stats, setStats] = useState({ students: 0, instructors: 0, admins: 0, courses: 0, enrollments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/admin/stats`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setStats(res.data);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch stats");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalUsers = stats.students + stats.instructors + stats.admins;

  return (
    <div className="space-y-6">
      <WelcomeBanner name={`${userName || "Admin"} 🛡️`} text="Overview of everything happening on EduSphere." />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Students" value={stats.students} icon={FiUsers} tone="indigo" loading={loading} />
        <StatCard label="Instructors" value={stats.instructors} icon={FiUserCheck} tone="amber" loading={loading} />
        <StatCard label="Admins" value={stats.admins} icon={FiShield} tone="rose" loading={loading} />
        <StatCard label="Courses" value={stats.courses} icon={FiBookOpen} tone="green" loading={loading} />
        <StatCard label="Enrollments" value={stats.enrollments} icon={FiLayers} tone="violet" loading={loading} />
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