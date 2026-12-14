import React from "react";
import { FiSearch } from "react-icons/fi";

export function WelcomeBanner({ greeting = "Welcome back", name, text }) {
  return (
    <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 sm:p-8 text-white shadow-sm">
      <p className="text-sm text-indigo-100">{greeting}</p>
      <h2 className="text-2xl sm:text-3xl font-bold mt-1">{name}</h2>
      {text && <p className="mt-2 text-indigo-100 max-w-xl">{text}</p>}
    </div>
  );
}

const TONES = {
  indigo: "bg-indigo-50 text-indigo-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  violet: "bg-violet-50 text-violet-600",
  sky: "bg-sky-50 text-sky-600",
};

export function StatCard({ label, value, icon: Icon, tone = "indigo", loading }) {
  return (
    <div className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0">
      <span className={`grid place-items-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl shrink-0 ${TONES[tone]}`}>
        {Icon && <Icon size={20} />}
      </span>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm text-slate-500 leading-tight">{label}</p>
        {loading ? (
          <div className="h-6 w-10 mt-1 rounded bg-slate-200 animate-pulse" />
        ) : (
          <p className="text-xl sm:text-2xl font-bold text-slate-800">{value}</p>
        )}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const AVATAR_TONES = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
];

export function Avatar({ name = "?", className = "w-9 h-9" }) {
  const sum = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (
    <span className={`grid place-items-center rounded-full font-semibold shrink-0 ${AVATAR_TONES[sum % AVATAR_TONES.length]} ${className}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

const ROLE_TONES = {
  admin: "bg-rose-50 text-rose-700",
  instructor: "bg-amber-50 text-amber-700",
  student: "bg-indigo-50 text-indigo-700",
};

export const userHandle = (u) => (u?.username ? `@${u.username}` : u?.email || "");

export function RoleBadge({ role, superAdmin }) {
  if (superAdmin) return <span className="badge bg-slate-800 text-white">Super admin</span>;
  return (
    <span className={`badge capitalize ${ROLE_TONES[role] || "bg-slate-100 text-slate-700"}`}>{role}</span>
  );
}

export function SearchBox({ value, onChange, placeholder = "Search..." }) {
  return (
    <div className="relative w-full sm:w-72">
      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9"
      />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="card text-center py-14 px-4">
      {Icon && (
        <span className="mx-auto grid place-items-center w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 mb-4">
          <Icon size={26} />
        </span>
      )}
      <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
      {text && <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-4 animate-pulse">
          <div className="h-40 rounded-xl bg-slate-200" />
          <div className="h-4 w-3/4 bg-slate-200 rounded mt-4" />
          <div className="h-3 w-full bg-slate-100 rounded mt-3" />
          <div className="h-3 w-2/3 bg-slate-100 rounded mt-2" />
        </div>
      ))}
    </div>
  );
}