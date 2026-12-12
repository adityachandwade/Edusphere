import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import FeatureLayout from "../layouts/FeatureLayout";
import DashboardCard from "./DashboardCard";
import { API_URL } from "../apiConfig";

function AdminDashboard() {
  const token = localStorage.getItem("token");
  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    admins: 0,
    courses: 0,
    enrollments: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/admin/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setStats(res.data);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch stats");
      }
    };
    fetchStats();
  }, [token]);

  const totalUsers = stats.students + stats.instructors + stats.admins;

  const statCards = [
    { label: "Students", value: stats.students, color: "bg-blue-100" },
    { label: "Instructors", value: stats.instructors, color: "bg-yellow-100" },
    { label: "Admins", value: stats.admins, color: "bg-red-100" },
    { label: "Courses", value: stats.courses, color: "bg-green-100" },
    { label: "Enrollments", value: stats.enrollments, color: "bg-purple-100" },
  ];

  return (
    <FeatureLayout>
      <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {statCards.map((s) => (
          <div key={s.label} className={`${s.color} p-4 rounded-lg shadow text-center`}>
            <h4 className="font-semibold">{s.label}</h4>
            <p className="text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DashboardCard
          title="Manage Users"
          description="View, add or remove students, instructors and admins."
          route="/manage-users"
          count={totalUsers}
        />
        <DashboardCard
          title="System Settings"
          description="Configure the platform."
          route="/system-settings"
        />
      </div>
    </FeatureLayout>
  );
}

export default AdminDashboard;