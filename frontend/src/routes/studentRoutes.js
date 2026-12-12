// src/routes/studentRoutes.js
import React from "react";
import { Routes, Route } from "react-router-dom";
import StudentDashboard from "../components/StudentDashboard";
import MyCourses from "../pages/student/MyCourses";
import MyAssignments from "../pages/student/MyAssignments";
import MyPerformance from "../pages/student/MyPerformance";

function StudentRoutes() {
  return (
    <Routes>
      {/* Student Dashboard */}
      <Route path="/student-dashboard" element={<StudentDashboard />} />

      {/* Student Features */}
      <Route path="/student/courses" element={<MyCourses />} />
      <Route path="/student/assignments" element={<MyAssignments />} />
      <Route path="/student/performance" element={<MyPerformance />} />
    </Routes>
  );
}

export default StudentRoutes;
