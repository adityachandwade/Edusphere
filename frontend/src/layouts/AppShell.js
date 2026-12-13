import React, { useContext, useState } from "react";
import { NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiGrid, FiBookOpen, FiLayers, FiFileText, FiUsers,
  FiSettings, FiUser, FiLogOut, FiMenu, FiX, FiTrendingUp,
} from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";

const NAV = {
  student: [
    { to: "/student-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/courses", label: "Browse courses", icon: FiBookOpen },
    { to: "/my-enrollments", label: "My enrollments", icon: FiLayers },
    { to: "/assignments", label: "Assignments", icon: FiFileText },
    { to: "/performance", label: "My performance", icon: FiTrendingUp },
  ],
  instructor: [
    { to: "/instructor-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/instructor/courses", label: "My courses", icon: FiBookOpen },
    { to: "/instructor/enrolled-students", label: "Enrolled students", icon: FiUsers },
  ],
  admin: [
    { to: "/admin-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/manage-users", label: "Manage users", icon: FiUsers },
    { to: "/system-settings", label: "System settings", icon: FiSettings },
  ],
};

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
    isActive
      ? "bg-indigo-50 text-indigo-700"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

export default function AppShell() {
  const { token, userName, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const role = localStorage.getItem("userRole");
  if (!token && !localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  const links = NAV[role] || [];
  const initial = (userName || "U").charAt(0).toUpperCase();

  const handleLogout = () => {
    logout();
    localStorage.removeItem("userRole");
    toast.success("Logged out successfully!");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold">
              E
            </span>
            <span className="text-lg font-bold text-slate-800">EduSphere</span>
          </div>
          <button className="lg:hidden text-slate-500" onClick={() => setOpen(false)}>
            <FiX size={20} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass} onClick={() => setOpen(false)}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-1">
          <NavLink to="/profile" className={linkClass} onClick={() => setOpen(false)}>
            <FiUser size={18} />
            Profile
          </NavLink>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <FiLogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/80 backdrop-blur border-b border-slate-200 flex items-center justify-between px-4 sm:px-6">
          <button className="lg:hidden text-slate-600" onClick={() => setOpen(true)}>
            <FiMenu size={22} />
          </button>
          <p className="hidden lg:block text-sm text-slate-500 capitalize">{role} portal</p>

          <div className="flex items-center gap-3 ml-auto">
            <div className="text-right leading-tight hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{userName || "User"}</p>
              <p className="text-xs text-slate-500 capitalize">{role}</p>
            </div>
            <span className="grid place-items-center w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
              {initial}
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}