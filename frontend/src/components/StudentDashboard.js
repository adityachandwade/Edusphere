import { API_URL } from "../apiConfig";
// src/components/StudentDashboard.js
import React, { useEffect, useState, useContext } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { jwtDecode } from "jwt-decode"; // ✅ Correct import
import DashboardCard from "./DashboardCard";
import { studentLinks } from "../config/dashboardConfig";
import { AuthContext } from "../context/AuthContext";
import FeatureLayout from "../layouts/FeatureLayout";


function StudentDashboard() {
  const { userName, logout } = useContext(AuthContext);

  const [stats, setStats] = useState({ courses: 0, assignments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("You are not logged in!");
        setLoading(false);
        return;
      }

      // ✅ Decode token safely
      let decoded;
      try {
        decoded = jwtDecode(token);
        const now = Date.now() / 1000;
        if (decoded.exp && decoded.exp < now) {
          toast.error("Session expired. Please log in again.");
          logout();
          setLoading(false);
          return;
        }
      } catch (err) {
        console.error("Invalid token:", err);
        toast.error("Invalid session. Please log in again.");
        logout();
        setLoading(false);
        return;
      }

      try {
        const enrollRes = await axios.get(
          `${API_URL}/api/enrollments/my-courses`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const enrolledCourses =Array.isArray(enrollRes.data) ? enrollRes.data : [];

        // Count assignments
        let totalAssignments = 0;
        await Promise.all(
          enrolledCourses.map(async course => {
            if (course.courseId?._id) {
              try {
                const assignRes = await axios.get(
                  `${API_URL}/api/assignments/${course.courseId._id}`,
                  { headers: { Authorization: `Bearer ${token}` } }
                );
                totalAssignments += Array.isArray(assignRes.data)
                  ? assignRes.data.length
                  : 0;
              } catch (err) {
                console.warn(`Failed to fetch assignments for ${course.courseId._id}`);
              }
            }
          })
        );

        setStats({ courses: enrolledCourses.length, assignments: totalAssignments });
      } catch (err) {
        console.error("Error fetching enrollments:", err);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [logout]);

  const statsData = [
    { title: "Enrolled Courses", value: stats.courses, bgColor: "bg-blue-100", textColor: "text-blue-800" },
    { title: "Assignments", value: stats.assignments, bgColor: "bg-green-100", textColor: "text-green-800" },
  ];

  return (
    <FeatureLayout>
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h3 className="text-2xl font-bold text-gray-800 mb-2">
          Welcome, {userName || "Student"} 🎓
        </h3>
        <p className="text-gray-600">Access your courses, assignments, and track your performance here.</p>

        {!loading && (
          <div className="flex gap-6 mt-4 flex-wrap">
            {statsData.map(stat => (
              <div
                key={stat.title}
                className={`${stat.bgColor} ${stat.textColor} p-4 rounded-lg shadow flex-1 text-center hover:scale-105 transition-transform duration-200 min-w-[120px]`}
              >
                <h4 className="font-semibold">{stat.title}</h4>
                <p className="text-2xl font-bold">{stat.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {studentLinks.map((link, index) => {
          let dynamicCount;
          if (link.title === "My Courses") dynamicCount = stats.courses;
          if (link.title === "My Assignments") dynamicCount = stats.assignments;
          return <DashboardCard key={index} {...link} count={dynamicCount} />;
        })}
      </div>
    </FeatureLayout>
  );
}

export default StudentDashboard;
