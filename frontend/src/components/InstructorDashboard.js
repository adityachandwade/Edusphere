import { API_URL } from "../apiConfig";
// src/components/InstructorDashboard.js
import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { toast } from "react-toastify";

function InstructorDashboard() {
  const { userName, logout } = useContext(AuthContext);

  const [stats, setStats] = useState({ courses: 0, students: 0 });
  const [loading, setLoading] = useState(true);

  const instructorLinks = [
    {
      title: "Manage Courses",
      description: "Add, edit, or remove your courses.",
      route: "/instructor/courses",
    },
    {
      title: "Enrolled Students",
      description: "View students enrolled in your courses.",
      route: "/instructor/enrolled-students",
    },
  ];

  useEffect(() => {
    const fetchStats = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
    
      let instructorId;
      try {
        const decoded = jwtDecode(token);
        instructorId = decoded.id;
        const now = Date.now() / 1000;
        if (decoded.exp && decoded.exp < now) {
          toast.error("Session expired. Please log in again.");
          logout();
          return;
        }
      } catch (err) {
        console.error("Invalid token:", err);
        logout();
        return;
      }

      try {
        // get instructor’s courses
        const coursesRes = await axios.get(
          `${API_URL}/api/courses/my-courses`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const instructorCourses = coursesRes.data.courses || [];

        // get enrollments for these courses
        const enrollRes = await axios.get(
          `${API_URL}/api/enrollments/instructor`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const studentIds = enrollRes.data.map(e => e.studentId._id);
        const uniqueStudents = [...new Set(studentIds)];

        setStats({
          courses: instructorCourses.length,
          students: uniqueStudents.length,
        });
      } catch (err) {
        console.error("Error fetching instructor stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [logout]);

  return (
    <div className="space-y-6">
      {/* Welcome & Stats */}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-2xl font-bold text-gray-800 mb-2">
          Welcome, {userName || "Instructor"} 👩‍🏫
        </h3>
        <p className="text-gray-600">
          Manage your courses and view enrolled students here.
        </p>

        {!loading && (
          <div className="flex gap-6 mt-4 flex-wrap">
            <div className="bg-blue-100 text-blue-800 p-4 rounded-lg shadow flex-1 text-center min-w-[120px]">
              <h4 className="font-semibold">Courses</h4>
              <p className="text-2xl font-bold">{stats.courses}</p>
            </div>
            <div className="bg-yellow-100 text-yellow-800 p-4 rounded-lg shadow flex-1 text-center min-w-[120px]">
              <h4 className="font-semibold">Students</h4>
              <p className="text-2xl font-bold">{stats.students}</p>
            </div>
          </div>
        )}
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {instructorLinks.map((link, index) => {
          let count;
          if (link.title === "Manage Courses") count = stats.courses;
          if (link.title === "Enrolled Students") count = stats.students;

          return <DashboardCard key={index} {...link} count={count} />;
        })}
      </div>
    </div>
  );
}

export default InstructorDashboard;
