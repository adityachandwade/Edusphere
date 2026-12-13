import React from "react";
import { FiBookOpen, FiCheckCircle, FiUsers } from "react-icons/fi";

// ✏️ Edit these two values
const DEVELOPER = { name: "Aditya Chandwade", url: "https://github.com/adityachandwade" };

const FEATURES = [
  { icon: FiBookOpen, text: "Learn from courses built by instructors" },
  { icon: FiCheckCircle, text: "Submit assignments and get graded feedback" },
  { icon: FiUsers, text: "Everything in one simple dashboard" },
];

const Logo = ({ dark }) => (
  <div className="flex items-center gap-2">
    <span className={`grid place-items-center w-9 h-9 rounded-xl font-bold ${dark ? "bg-indigo-600 text-white" : "bg-white/20 text-white"}`}>
      E
    </span>
    <span className={`text-lg font-bold ${dark ? "text-slate-800" : "text-white"}`}>EduSphere</span>
  </div>
);

const DevLink = ({ className }) => (
  <a href={DEVELOPER.url} target="_blank" rel="noopener noreferrer" className={className}>
    {DEVELOPER.name}
  </a>
);

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-12 text-white">
        <Logo />
        <div>
          <h1 className="text-4xl font-bold leading-tight">Learn, teach and manage in one place.</h1>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-indigo-100">
                <span className="grid place-items-center w-9 h-9 rounded-lg bg-white/15">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">
          © {new Date().getFullYear()} EduSphere · Developed by{" "}
          <DevLink className="font-semibold text-white hover:underline" />
        </p>
      </div>

      <div className="flex flex-col items-center justify-center p-6 sm:p-10 bg-slate-50 min-h-screen lg:min-h-0">
        <div className="w-full max-w-md my-auto">
          <div className="lg:hidden mb-8">
            <Logo dark />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
          <p className="text-slate-500 mt-1 mb-6">{subtitle}</p>
          {children}
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
        <p className="lg:hidden mt-8 text-xs text-slate-400">
          Developed by <DevLink className="font-medium text-slate-500 hover:text-indigo-600" />
        </p>
      </div>
    </div>
  );
}