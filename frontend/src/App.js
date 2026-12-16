import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { SettingsProvider } from "./context/SettingsContext";

import { AuthProvider } from "./context/AuthContext";
import AppShell from "./layouts/AppShell";
import PrivateRoute from "./components/PrivateRoute";

import Register from "./components/Register";
import Login from "./components/Login";
import StudentDashboard from "./components/StudentDashboard";
import InstructorDashboard from "./components/InstructorDashboard";
import AdminDashboard from "./components/AdminDashboard";
import Profile from "./components/Profile";
import ServerWake from "./components/ServerWake";
import { ConfirmProvider } from "./context/ConfirmContext";
import AdminRecovery from "./pages/AdminRecovery";
import Leaderboard from "./pages/Leaderboard";

// Instructor pages
import ManageCourses from "./pages/ManageCourses";
import InstructorAssignments from "./pages/InstructorAssignments";
import EnrolledStudents from "./pages/EnrolledStudents";
import InstructorQuizzes from "./pages/InstructorQuizzes";
import InstructorMaterials from "./pages/InstructorMaterials";

// Student pages
import Courses from "./pages/Courses";
import Assignments from "./pages/Assignments";
import MyEnrollments from "./pages/MyEnrollments";
import CourseDetail from "./pages/CourseDetail";
import MyPerformance from "./pages/MyPerformance";
import Quizzes from "./pages/Quizzes";
import TakeQuiz from "./pages/TakeQuiz";

// Admin pages
import ManageUsers from "./pages/ManageUsers";
import SystemSettings from "./pages/SystemSettings";

import StudentsPerformance from "./pages/StudentsPerformance";
import StudentPerformanceDetail from "./pages/StudentPerformanceDetail";
import InstructorsPerformance from "./pages/InstructorsPerformance";
import InstructorPerformanceDetail from "./pages/InstructorPerformanceDetail";

const HOME = {
  student: "/student-dashboard",
  instructor: "/instructor-dashboard",
  admin: "/admin-dashboard",
};

function RoleRedirect() {
  const role = localStorage.getItem("userRole");
  return <Navigate to={HOME[role] || "/login"} replace />;
}

const guard = (role, element) => <PrivateRoute role={role}>{element}</PrivateRoute>;

function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ConfirmProvider>
          <ServerWake />
          <Router>
            <Routes>
              {/* Public */}
              <Route path="/" element={<Navigate to="/login" />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin-recovery" element={<AdminRecovery />} />

              {/* Everything below shares the sidebar layout */}
              <Route element={<AppShell />}>
                <Route path="/dashboard" element={<RoleRedirect />} />
                <Route path="/profile" element={guard(undefined, <Profile />)} />
                <Route path="/instructor/students" element={guard("instructor", <StudentsPerformance />)} />
                <Route path="/instructor/students/:id" element={guard("instructor", <StudentPerformanceDetail />)} />
                <Route path="/admin/students" element={guard("admin", <StudentsPerformance />)} />
                <Route path="/admin/students/:id" element={guard("admin", <StudentPerformanceDetail />)} />
                <Route path="/admin/instructors" element={guard("admin", <InstructorsPerformance />)} />
                <Route path="/admin/instructors/:id" element={guard("admin", <InstructorPerformanceDetail />)} />
                <Route path="/leaderboard" element={guard(undefined, <Leaderboard />)} />

                {/* Student */}
                <Route path="/student-dashboard" element={guard("student", <StudentDashboard />)} />
                <Route path="/courses" element={guard("student", <Courses />)} />
                <Route path="/courses/:id" element={guard("student", <CourseDetail />)} />
                <Route path="/assignments" element={guard("student", <Assignments />)} />
                <Route path="/assignments/:courseId" element={guard("student", <Assignments />)} />
                <Route path="/my-enrollments" element={guard("student", <MyEnrollments />)} />
                <Route path="/performance" element={guard("student", <MyPerformance />)} />
                <Route path="/quizzes" element={guard("student", <Quizzes />)} />
                <Route path="/quizzes/:id" element={guard("student", <TakeQuiz />)} />

                {/* Instructor */}
                <Route path="/instructor-dashboard" element={guard("instructor", <InstructorDashboard />)} />
                <Route path="/instructor/courses" element={guard("instructor", <ManageCourses />)} />
                <Route path="/instructor/assignments/:courseId" element={guard("instructor", <InstructorAssignments />)} />
                <Route path="/instructor/enrolled-students" element={guard("instructor", <EnrolledStudents />)} />
                <Route path="/instructor/quizzes/:courseId" element={guard("instructor", <InstructorQuizzes />)} />
                <Route path="/instructor/materials/:courseId" element={guard("instructor", <InstructorMaterials />)} />

                {/* Admin */}
                <Route path="/admin-dashboard" element={guard("admin", <AdminDashboard />)} />
                <Route path="/manage-users" element={guard("admin", <ManageUsers />)} />
                <Route path="/system-settings" element={guard("admin", <SystemSettings />)} />
              </Route>

              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>

            <ToastContainer
              position="top-center"
              autoClose={2500}
              limit={3}
              toastClassName="!rounded-2xl !shadow-lift"
            />
          </Router>
        </ConfirmProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;