import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";

import Register from "./components/Register";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import StudentDashboard from "./components/StudentDashboard";
import InstructorDashboard from "./components/InstructorDashboard";
import AdminDashboard from "./components/AdminDashboard";
import Profile from "./components/Profile";

// Instructor Pages
import ManageCourses from "./pages/ManageCourses";
import ManageAssignments from "./pages/ManageAssignments";
import EnrolledStudents from "./pages/EnrolledStudents";

// Student Pages
import Courses from "./pages/Courses";
import Assignments from "./pages/Assignments";
import MyEnrollments from "./pages/MyEnrollments";
import CourseDetail from "./pages/CourseDetail";

// Admin Pages
import ManageUsers from "./pages/ManageUsers";
import SystemSettings from "./pages/SystemSettings";
import StudentPerformance from "./pages/StudentPerformance";

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />

          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Navigate to="/login" />} />
            <Route path="/register" element={<Register />} />
            <Route path="/login" element={<Login />} />

            {/* Generic Dashboard */}
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />

            {/* Student Routes */}
            <Route
              path="/student-dashboard"
              element={
                <PrivateRoute role="student">
                  <StudentDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/courses"
              element={
                <PrivateRoute role="student">
                  <Courses />
                </PrivateRoute>
              }
            />
            <Route
              path="/courses/:id"
              element={
                <PrivateRoute role="student">
                  <CourseDetail />
                </PrivateRoute>
              }
            />

            <Route path="/assignments" element={<Assignments />} />
            <Route
              path="/assignments/:courseId"
              element={
                <PrivateRoute role="student">
                  <Assignments />
                </PrivateRoute>
              }
            />
            <Route
              path="/my-enrollments"
              element={
                <PrivateRoute role="student">
                  <MyEnrollments />
                </PrivateRoute>
              }
            />
            

            {/* Instructor Routes */}
            <Route
              path="/instructor-dashboard"
              element={
                <PrivateRoute role="instructor">
                  <InstructorDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/instructor/courses"
              element={
                <PrivateRoute role="instructor">
                  <ManageCourses />
                </PrivateRoute>
              }
            />

            

            <Route
              path="/instructor/assignments/:courseId"
              element={
                <PrivateRoute role="instructor">
                  <ManageAssignments />
                </PrivateRoute>
              }
            />
            <Route
              path="/instructor/enrolled-students"
              element={
                <PrivateRoute role="instructor">
                  <EnrolledStudents />
                </PrivateRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin-dashboard"
              element={
                <PrivateRoute role="admin">
                  <AdminDashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/manage-users"
              element={
                <PrivateRoute role="admin">
                  <ManageUsers />
                </PrivateRoute>
              }
            />
            <Route
              path="/system-settings"
              element={
                <PrivateRoute role="admin">
                  <SystemSettings />
                </PrivateRoute>
              }
            />
            <Route
              path="/student-performance"
              element={
                <PrivateRoute role="instructor">
                  <StudentPerformance />
                </PrivateRoute>
              }
            />

            {/* Profile */}
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />
          </Routes>

          <ToastContainer position="top-right" autoClose={2000} />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
