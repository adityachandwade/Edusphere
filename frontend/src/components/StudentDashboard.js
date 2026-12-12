import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiBookOpen, FiLayers, FiFileText } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import DashboardCard from "./DashboardCard";
import { WelcomeBanner, StatCard } from "./ui";
import { API_URL } from "../apiConfig";

const LINKS = [
  { title: "Browse courses", description: "Find new courses and enroll.", route: "/courses", icon: FiBookOpen },
  { title: "My enrollments", description: "Open the courses you've joined.", route: "/my-enrollments", icon: FiLayers, key: "courses" },
  { title: "Assignments", description: "See deadlines, submit work and view grades.", route: "/assignments", icon: FiFileText, key: "assignments" },
];

function StudentDashboard() {
  const { userName } = useContext(AuthContext);
  const [stats, setStats] = useState({ courses: 0, assignments: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      try {
        const enrollRes = await axios.get(`${API_URL}/api/enrollments/my-courses`, { headers });
        const enrolled = Array.isArray(enrollRes.data) ? enrollRes.data : [];

        const counts = await Promise.all(
          enrolled
            .filter((e) => e.courseId?._id)
            .map(async (e) => {
              try {
                const r = await axios.get(`${API_URL}/api/assignments/${e.courseId._id}`, { headers });
                return Array.isArray(r.data) ? r.data.length : 0;
              } catch {
                return 0;
              }
            })
        );
        setStats({ courses: enrolled.length, assignments: counts.reduce((a, b) => a + b, 0) });
      } catch (err) {
        console.error("Error loading dashboard:", err);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <WelcomeBanner
        name={`${userName || "Student"} 🎓`}
        text="Pick up where you left off: browse courses, hand in assignments and check your grades."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard label="Enrolled courses" value={stats.courses} icon={FiLayers} tone="indigo" loading={loading} />
        <StatCard label="Assignments" value={stats.assignments} icon={FiFileText} tone="green" loading={loading} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {LINKS.map(({ key, ...link }) => (
          <DashboardCard key={link.title} {...link} count={key ? stats[key] : undefined} />
        ))}
      </div>
    </div>
  );
}

export default StudentDashboard;