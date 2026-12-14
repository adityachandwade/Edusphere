import React from "react";
import { FiBookOpen, FiCheckCircle, FiUsers, FiAward } from "react-icons/fi";
import { useSettings } from "../context/SettingsContext";
import { DEVELOPER } from "../config/developer";

const FEATURES = [
  { icon: FiBookOpen, text: "Courses, notes and videos in one place" },
  { icon: FiCheckCircle, text: "Assignments with graded feedback" },
  { icon: FiAward, text: "Quizzes that mark themselves" },
];

const Logo = ({ name }) => (
  <div className="flex items-center gap-2.5">
    <span className="grid place-items-center w-10 h-10 rounded-2xl bg-white/20 text-white font-display font-bold backdrop-blur">
      {name.charAt(0).toUpperCase()}
    </span>
    <span className="font-display text-lg font-bold text-white">{name}</span>
  </div>
);

const DevLink = ({ className }) => (
  <a href={DEVELOPER.url} target="_blank" rel="noopener noreferrer" className={className}>
    {DEVELOPER.name}
  </a>
);

const heroBg = {
  background:
    "radial-gradient(120% 140% at 100% 0%, #818cf8 0%, rgba(129,140,248,0) 55%), radial-gradient(90% 120% at 0% 100%, #4338ca 0%, rgba(67,56,202,0) 60%), #4f46e5",
};

export default function AuthLayout({ title, subtitle, children, footer }) {
  const { settings } = useSettings();
  const name = settings.centreName;

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-2">
      {/* Phones and tablets: compact hero */}
      <div
        className="relative overflow-hidden px-6 pt-[calc(2rem+env(safe-area-inset-top))] pb-14 lg:hidden"
        style={heroBg}
      >
        <span className="pointer-events-none absolute -right-10 -top-12 w-48 h-48 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute right-20 -bottom-16 w-36 h-36 rounded-full bg-white/10" />
        <div className="relative">
          <Logo name={name} />
          <h1 className="mt-6 font-display text-[26px] font-bold leading-tight text-white max-w-xs">
            Learn, teach and manage in one place.
          </h1>
        </div>
      </div>

      {/* Large screens: split panel */}
      <div className="relative overflow-hidden hidden lg:flex flex-col justify-between p-12 text-white" style={heroBg}>
        <span className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -left-16 bottom-24 w-56 h-56 rounded-full bg-white/5" />
        <div className="relative">
          <Logo name={name} />
        </div>

        <div className="relative">
          <h1 className="font-display text-4xl font-bold leading-tight max-w-md">
            Learn, teach and manage in one place.
          </h1>
          <ul className="mt-8 space-y-3">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-indigo-100">
                <span className="grid place-items-center w-9 h-9 rounded-xl bg-white/15">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <div className="relative mt-10 h-44">
            <div className="absolute left-0 top-0 w-56 -rotate-3 rounded-2xl bg-white p-4 text-slate-800 shadow-xl">
              <p className="text-xs text-slate-500">Quiz score</p>
              <p className="font-display text-2xl font-bold">92%</p>
              <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full w-[92%] rounded-full bg-indigo-500" />
              </div>
            </div>
            <div className="absolute left-28 top-20 w-64 rotate-2 rounded-2xl bg-white p-4 text-slate-800 shadow-xl flex items-center gap-3">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
                <FiUsers size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold">Assignment graded</p>
                <p className="text-xs text-slate-500">Great work, keep it up</p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-sm text-indigo-200">
          © {new Date().getFullYear()} · Developed by{" "}
          <DevLink className="font-semibold text-white hover:underline" />
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 -mt-6 lg:mt-0 rounded-t-[32px] lg:rounded-none bg-white lg:bg-[#f5f6fb] px-6 pt-8 pb-8 sm:px-10 flex flex-col">
        <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{title}</h2>
          <p className="text-slate-500 mt-1.5 mb-6">{subtitle}</p>

          {settings.maintenanceMode && (
            <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              {settings.maintenanceMessage || "The site is under maintenance."} Only admins can log in right now.
            </div>
          )}

          {children}
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>

        <p className="lg:hidden mt-8 text-center text-xs text-slate-400">
          Developed by <DevLink className="font-medium text-slate-500 hover:text-indigo-600" />
        </p>
      </div>
    </div>
  );
}