import React from "react";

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
    <div className="card p-5 flex items-center gap-4">
      <span className={`grid place-items-center w-12 h-12 rounded-xl ${TONES[tone]}`}>
        {Icon && <Icon size={22} />}
      </span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        {loading ? (
          <div className="h-7 w-12 mt-1 rounded bg-slate-200 animate-pulse" />
        ) : (
          <p className="text-2xl font-bold text-slate-800">{value}</p>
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