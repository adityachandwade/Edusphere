import React, { useContext, useEffect, useState } from "react";
import { NavLink, Outlet, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiGrid, FiHome, FiBookOpen, FiLayers, FiFileText, FiHelpCircle, FiTrendingUp, FiUsers, FiBriefcase,
  FiSettings, FiUser, FiLogOut, FiMenu, FiX, FiTool, FiAlertTriangle, FiKey, FiInfo,
} from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import ConfirmDialog from "../components/ConfirmDialog";

const NAV = {
  student: [
    { to: "/student-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/courses", label: "Browse courses", icon: FiBookOpen },
    { to: "/my-enrollments", label: "My enrollments", icon: FiLayers },
    { to: "/assignments", label: "Assignments", icon: FiFileText },
    { to: "/quizzes", label: "Quizzes", icon: FiHelpCircle },
    { to: "/performance", label: "My performance", icon: FiTrendingUp },
  ],
  instructor: [
    { to: "/instructor-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/instructor/courses", label: "My courses", icon: FiBookOpen },
    { to: "/instructor/enrolled-students", label: "Enrolled students", icon: FiUsers },
    { to: "/instructor/students", label: "Student performance", icon: FiTrendingUp },
  ],
  admin: [
    { to: "/admin-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/manage-users", label: "Manage users", icon: FiUsers },
    { to: "/admin/students", label: "Student performance", icon: FiTrendingUp },
    { to: "/admin/instructors", label: "Instructor performance", icon: FiBriefcase },
    { to: "/system-settings", label: "System settings", icon: FiSettings },
  ],
};

// the most-used screens, shown as tabs at the bottom of a phone
const BOTTOM = {
  student: [
    { to: "/student-dashboard", label: "Home", icon: FiHome },
    { to: "/my-enrollments", label: "Courses", icon: FiLayers },
    { to: "/assignments", label: "Tasks", icon: FiFileText },
    { to: "/quizzes", label: "Quizzes", icon: FiHelpCircle },
    { to: "/performance", label: "Progress", icon: FiTrendingUp },
  ],
  instructor: [
    { to: "/instructor-dashboard", label: "Home", icon: FiHome },
    { to: "/instructor/courses", label: "Courses", icon: FiBookOpen },
    { to: "/instructor/enrolled-students", label: "Enrolled", icon: FiUsers },
    { to: "/instructor/students", label: "Results", icon: FiTrendingUp },
  ],
  admin: [
    { to: "/admin-dashboard", label: "Home", icon: FiHome },
    { to: "/manage-users", label: "Users", icon: FiUsers },
    { to: "/admin/students", label: "Students", icon: FiTrendingUp },
    { to: "/system-settings", label: "Settings", icon: FiSettings },
  ],
};

const LEAVE_MESSAGE =
  "You're in the middle of a quiz. Your answers are saved on this device, but the timer keeps running. Leave anyway?";

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-xl text-sm font-medium transition-colors ${
    isActive
      ? "bg-indigo-50 text-indigo-700"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

export default function AppShell() {
  const { token, userName, logout } = useContext(AuthContext);
  const { settings, refreshSettings } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  // close the menu after navigating, and stop the page scrolling behind it
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const role = localStorage.getItem("userRole");
  if (!token && !localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  const confirmLeave = (e) => {
    if (window.__quizInProgress && !window.confirm(LEAVE_MESSAGE)) {
      e.preventDefault();
      return;
    }
    setOpen(false);
  };

  const handleLogout = () => {
    
    logout();
    localStorage.removeItem("userRole");
    localStorage.removeItem("mustChangePassword");
    localStorage.removeItem("isSuperAdmin");
    toast.success("Logged out successfully!");
    navigate("/login");
  };

  // Everyone except admins sees this while maintenance mode is on
  if (settings.maintenanceMode && role !== "admin") {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50 p-6">
        <div className="card max-w-md w-full p-8 text-center">
          <span className="mx-auto grid place-items-center w-14 h-14 rounded-2xl bg-amber-50 text-amber-600">
            <FiTool size={26} />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-800">We'll be right back</h1>
          <p className="mt-2 text-slate-500">
            {settings.maintenanceMessage || "The site is temporarily unavailable."}
          </p>
          <div className="mt-6 flex gap-3 justify-center">
            <button onClick={refreshSettings} className="btn-primary">Check again</button>
            <button onClick={handleLogout} className="btn-secondary">Log out</button>
          </div>
        </div>
      </div>
    );
  }

  const links = NAV[role] || [];
  const bottomLinks = BOTTOM[role] || [];
  const initial = (userName || "U").charAt(0).toUpperCase();
  const centre = settings.centreName || "EduSphere";
  const mustChange =
    localStorage.getItem("mustChangePassword") === "1" && location.pathname !== "/profile";
  // the quiz page has its own bottom bar
  const hideBottomNav = /^\/quizzes\/[^/]+$/.test(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar (a slide-out menu on phones) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:w-64 lg:max-w-none lg:z-auto lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold shrink-0">
              {centre.charAt(0).toUpperCase()}
            </span>
            <span className="text-lg font-bold text-slate-800 truncate">{centre}</span>
          </div>
          <button
            className="lg:hidden grid place-items-center w-11 h-11 -mr-2 text-slate-500"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <FiX size={22} />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass} onClick={confirmLeave}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-1 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <NavLink to="/profile" className={linkClass} onClick={confirmLeave}>
            <FiUser size={18} />
            Profile
          </NavLink>
          <button
            onClick={() => setConfirmLogout(true)}
            className="w-full flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <FiLogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between px-3 sm:px-6 pt-[env(safe-area-inset-top)] box-content">
          <div className="flex items-center gap-1 lg:hidden min-w-0">
            <button
              className="grid place-items-center w-11 h-11 text-slate-600"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <FiMenu size={22} />
            </button>
            <span className="font-bold text-slate-800 truncate">{centre}</span>
          </div>
          <p className="hidden lg:block text-sm text-slate-500 capitalize">{role} portal</p>

          <div className="flex items-center gap-3 ml-auto">
            <div className="text-right leading-tight hidden sm:block">
              <p className="text-sm font-semibold text-slate-800">{userName || "User"}</p>
              <p className="text-xs text-slate-500 capitalize">{role}</p>
            </div>
            <Link
              to="/profile"
              onClick={confirmLeave}
              className="grid place-items-center w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-semibold"
              aria-label="Your profile"
            >
              {initial}
            </Link>
          </div>
        </header>

        {/* Banners */}
        {settings.maintenanceMode && role === "admin" && (
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-rose-600 px-4 py-2 text-sm font-medium text-white text-center">
            <FiAlertTriangle size={16} />
            Maintenance mode is ON. Only admins can use the site.
            <Link to="/system-settings" className="underline">Turn off</Link>
          </div>
        )}
        {settings.announcementEnabled && settings.announcementText && (
          <div className="flex items-start justify-center gap-2 bg-indigo-600 px-4 py-2 text-sm text-white">
            <FiInfo size={16} className="shrink-0 mt-0.5" />
            <span>{settings.announcementText}</span>
          </div>
        )}
        {mustChange && (
          <Link
            to="/profile"
            className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-900 hover:bg-amber-200 transition-colors text-center"
          >
            <FiKey size={16} className="shrink-0" />
            You're using a temporary password. Tap here to set your own.
          </Link>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Bottom tab bar (phones only) */}
      {!hideBottomNav && bottomLinks.length > 0 && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${bottomLinks.length}, minmax(0, 1fr))` }}>
            {bottomLinks.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={confirmLeave}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium transition-colors ${
                      isActive ? "text-indigo-600" : "text-slate-500 active:text-slate-800"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-600" />}
                      <Icon size={22} />
                      {label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message={window.__quizInProgress ? LEAVE_MESSAGE : "You'll need to sign in again to continue."}
        confirmLabel="Log out"
        danger
        onConfirm={() => {
          setConfirmLogout(false);
          handleLogout();
        }}
        onCancel={() => setConfirmLogout(false)}
      />
    </div>
  );
}