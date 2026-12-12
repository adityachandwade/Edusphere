import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { FiBookOpen, FiUsers } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard } from "./ui";
import { API_URL } from "../apiConfig";

function InstructorDashboard() {
  const { userName } = useContext(AuthContext);
  const [stats, setStats] = useState({ courses: 0, students: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      try {
        const [coursesRes, enrollRes] = await Promise.all([
          axios.get(`${API_URL}/api/courses/my-courses`, { headers }),
          axios.get(`${API_URL}/api/enrollments/instructor`, { headers }),
        ]);
        const courses = coursesRes.data.courses || [];
        const studentIds = (enrollRes.data || []).map((e) => e.studentId?._id).filter(Boolean);
        setStats({ courses: courses.length, students: new Set(studentIds).size });
      } catch (err) {
        console.error("Error fetching instructor stats:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <WelcomeBanner
        name={`${userName || "Instructor"} 👩‍🏫`}
        text="Create courses, set assignments and grade your students' work."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="My courses" value={stats.courses} icon={FiBookOpen} tone="indigo" loading={loading} />
        <StatCard label="Students" value={stats.students} icon={FiUsers} tone="amber" loading={loading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DashboardCard
          title="Manage courses"
          description="Add, edit or remove your courses, and open a course's assignments from there."
          route="/instructor/courses"
          icon={FiBookOpen}
          count={stats.courses}
        />
        <DashboardCard
          title="Enrolled students"
          description="See who is enrolled in your courses."
          route="/instructor/enrolled-students"
          icon={FiUsers}
          count={stats.students}
        />
      </div>
    </div>
  );
}

export default InstructorDashboard;