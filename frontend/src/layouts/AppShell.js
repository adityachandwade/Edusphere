import React, { useContext, useEffect, useState } from "react";
import { NavLink, Outlet, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FiGrid, FiHome, FiBookOpen, FiLayers, FiFileText, FiHelpCircle, FiTrendingUp, FiUsers, FiBriefcase,
  FiSettings, FiLogOut, FiMenu, FiX, FiTool, FiAlertTriangle, FiKey, FiInfo, FiShield,FiAward
} from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useConfirm } from "../context/ConfirmContext";
import { Avatar } from "../components/ui";

const NAV = {
  student: [
    { to: "/student-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/courses", label: "Browse courses", icon: FiBookOpen },
    { to: "/my-enrollments", label: "My enrollments", icon: FiLayers },
    { to: "/assignments", label: "Assignments", icon: FiFileText },
    { to: "/quizzes", label: "Quizzes", icon: FiHelpCircle },
    { to: "/performance", label: "My performance", icon: FiTrendingUp },
    { to: "/leaderboard", label: "Leaderboard", icon: FiAward },
  ],
  instructor: [
    { to: "/instructor-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/instructor/courses", label: "My courses", icon: FiBookOpen },
    { to: "/instructor/enrolled-students", label: "Enrolled students", icon: FiUsers },
    { to: "/instructor/students", label: "Student performance", icon: FiTrendingUp },
    { to: "/leaderboard", label: "Leaderboard", icon: FiAward },
  ],
  admin: [
    { to: "/admin-dashboard", label: "Dashboard", icon: FiGrid },
    { to: "/manage-users", label: "Manage users", icon: FiUsers },
    { to: "/admin/students", label: "Student performance", icon: FiTrendingUp },
    { to: "/admin/instructors", label: "Instructor performance", icon: FiBriefcase },
    { to: "/leaderboard", label: "Leaderboard", icon: FiAward },
    { to: "/system-settings", label: "System settings", icon: FiSettings },
  ],
};

// the most-used screens, shown in the dock at the bottom of a phone
const DOCK = {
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

export default function AppShell() {
  const { token, userName, logout } = useContext(AuthContext);
  const { settings, refreshSettings } = useSettings();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // close the menu after navigating, return to the top, and stop the page scrolling behind the menu
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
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

  // used by every link: asks first if a quiz is in progress
  const guardNav = async (e, to) => {
    if (window.__quizInProgress) {
      e.preventDefault();
      const ok = await confirm({
        title: "Leave this quiz?",
        message: LEAVE_MESSAGE,
        confirmLabel: "Leave quiz",
        danger: true,
      });
      if (ok) {
        setOpen(false);
        navigate(to);
      }
      return;
    }
    setOpen(false);
  };

  const handleLogout = () => {
    logout();
    ["userRole", "mustChangePassword", "isSuperAdmin", "needsRecoveryCodes"].forEach((k) =>
      localStorage.removeItem(k)
    );
    toast.success("Logged out successfully!");
    navigate("/login");
  };

  const askLogout = async () => {
    const ok = await confirm({
      title: "Log out?",
      message: window.__quizInProgress ? LEAVE_MESSAGE : "You'll need to sign in again to continue.",
      confirmLabel: "Log out",
      danger: true,
    });
    if (ok) handleLogout();
  };

  // Everyone except admins sees this while maintenance mode is on
  if (settings.maintenanceMode && role !== "admin") {
    return (
      <div className="min-h-screen grid place-items-center bg-[#f5f6fb] p-6">
        <div className="card max-w-md w-full p-8 text-center">
          <span className="mx-auto grid place-items-center w-16 h-16 rounded-3xl bg-amber-50 text-amber-600">
            <FiTool size={28} />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">We'll be right back</h1>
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
  const dockLinks = DOCK[role] || [];
  const centre = settings.centreName || "EduSphere";
  const roleLabel = localStorage.getItem("isSuperAdmin") === "1" ? "Super admin" : role;
  const mustChange =
    localStorage.getItem("mustChangePassword") === "1" && location.pathname !== "/profile";
  const needsCodes =
    role === "admin" && localStorage.getItem("needsRecoveryCodes") === "1" && location.pathname !== "/profile";
  // the quiz page has its own bottom bar
  const hideDock = /^\/quizzes\/[^/]+$/.test(location.pathname);
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="min-h-screen bg-[#f5f6fb] lg:flex">
      {open && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar (a slide-out menu on phones) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200/70 flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-[17rem] lg:max-w-none lg:z-auto lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid place-items-center w-10 h-10 rounded-2xl bg-indigo-600 text-white font-display font-bold shadow-[0_8px_16px_-8px_rgba(79,70,229,0.8)] shrink-0">
              {centre.charAt(0).toUpperCase()}
            </span>
            <span className="font-display text-lg font-bold text-slate-900 truncate">{centre}</span>
          </div>
          <button
            className="lg:hidden grid place-items-center w-11 h-11 -mr-2 text-slate-500"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <FiX size={22} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={(e) => guardNav(e, to)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 text-sm font-medium transition-all ${
                  isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid place-items-center w-9 h-9 rounded-xl transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.7)]"
                        : "bg-slate-100 text-slate-500 group-hover:bg-white"
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-100 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Link
            to="/profile"
            onClick={(e) => guardNav(e, "/profile")}
            className="flex items-center gap-3 rounded-2xl p-2 hover:bg-slate-50 transition-colors"
          >
            <Avatar name={userName || "U"} className="w-10 h-10" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-800 truncate">{userName || "User"}</span>
              <span className="block text-xs text-slate-500 capitalize">{roleLabel}</span>
            </span>
          </Link>
          <button
            onClick={askLogout}
            className="mt-1 w-full flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-2xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <FiLogOut size={18} />
            Log out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200/60 flex items-center justify-between px-3 sm:px-6 pt-[env(safe-area-inset-top)] box-content">
          <div className="flex items-center gap-1 lg:hidden min-w-0">
            <button
              className="grid place-items-center w-11 h-11 text-slate-600"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <FiMenu size={22} />
            </button>
            <span className="font-display font-bold text-slate-900 truncate">{centre}</span>
          </div>
          <p className="hidden lg:block text-sm text-slate-500">{today}</p>

          <Link
            to="/profile"
            onClick={(e) => guardNav(e, "/profile")}
            className="ml-auto flex items-center gap-3"
            aria-label="Your profile"
          >
            <span className="hidden sm:block text-right leading-tight">
              <span className="block text-sm font-semibold text-slate-800">{userName || "User"}</span>
              <span className="block text-xs text-slate-500 capitalize">{roleLabel}</span>
            </span>
            <Avatar name={userName || "U"} className="w-10 h-10" />
          </Link>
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
          <div className="flex items-start justify-center gap-2 bg-indigo-600 px-4 py-2.5 text-sm text-white">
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
        {needsCodes && (
          <Link
            to="/profile"
            className="flex items-center justify-center gap-2 bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition-colors text-center"
          >
            <FiShield size={16} className="shrink-0" />
            Create your recovery codes so you can reset your own password. Tap here.
          </Link>
        )}

        <main
          className={`flex-1 w-full max-w-6xl mx-auto px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10 ${
            hideDock ? "pb-28" : "pb-32"
          }`}
        >
          <div key={location.pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Floating dock (phones only) */}
      {!hideDock && dockLinks.length > 0 && (
        <nav
          className="lg:hidden fixed inset-x-3 z-30 rounded-[28px] bg-white/90 backdrop-blur-xl border border-slate-200/70 shadow-dock"
          style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
        >
          <ul className="grid gap-1 p-1.5" style={{ gridTemplateColumns: `repeat(${dockLinks.length}, minmax(0, 1fr))` }}>
            {dockLinks.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={(e) => guardNav(e, to)}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 min-h-[56px] rounded-[20px] text-[11px] font-semibold transition-all active:scale-95 ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-[0_10px_20px_-10px_rgba(79,70,229,0.9)]"
                        : "text-slate-500"
                    }`
                  }
                >
                  <Icon size={20} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}