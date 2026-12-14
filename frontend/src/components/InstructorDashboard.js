import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { FiBookOpen, FiUsers, FiTrendingUp } from "react-icons/fi";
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

  const firstName = (userName || "Instructor").split(" ")[0];

  return (
    <div className="space-y-5 sm:space-y-6">
      <WelcomeBanner
        name={firstName}
        text="Create courses, upload notes, set assignments and grade your students' work."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <StatCard label="My courses" value={stats.courses} icon={FiBookOpen} tone="indigo" loading={loading} />
        <StatCard label="Students" value={stats.students} icon={FiUsers} tone="amber" loading={loading} />
      </div>

      <div>
        <h3 className="font-bold text-slate-900 mb-3">Jump to</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <DashboardCard title="My courses" description="Add, edit and manage your courses, notes, assignments and quizzes." route="/instructor/courses" icon={FiBookOpen} tone="indigo" count={stats.courses} />
          <DashboardCard title="Enrolled students" description="See who is enrolled in your courses." route="/instructor/enrolled-students" icon={FiUsers} tone="amber" count={stats.students} />
          <DashboardCard title="Student performance" description="Grades, quiz scores and progress." route="/instructor/students" icon={FiTrendingUp} tone="green" />
        </div>
      </div>
    </div>
  );
}

export default InstructorDashboard;