import React, { useEffect, useState } from "react";
import { FiSearch, FiX, FiInbox, FiSunrise, FiSun, FiSunset, FiMoon } from "react-icons/fi";

export const TONES = {
  indigo: "bg-indigo-50 text-indigo-600",
  green: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  rose: "bg-rose-50 text-rose-600",
  violet: "bg-violet-50 text-violet-600",
  sky: "bg-sky-50 text-sky-600",
};

export function greetingFor(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return { text: "Still up? Let's make it count", Icon: FiMoon };
  if (h < 12) return { text: "Good morning", Icon: FiSunrise };
  if (h < 17) return { text: "Good afternoon", Icon: FiSun };
  return { text: "Good evening", Icon: FiSunset };
}

export function WelcomeBanner({ greeting, name, text, children }) {
  const g = greetingFor();
  const Icon = g.Icon;
  return (
    <div
      className="relative overflow-hidden rounded-[28px] p-5 sm:p-8 text-white shadow-lift"
      style={{
        background:
          "radial-gradient(120% 140% at 100% 0%, #818cf8 0%, rgba(129,140,248,0) 55%), radial-gradient(90% 120% at 0% 100%, #4338ca 0%, rgba(67,56,202,0) 60%), #4f46e5",
      }}
    >
      <span className="pointer-events-none absolute -right-8 -top-10 w-40 h-40 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute right-16 -bottom-14 w-32 h-32 rounded-full bg-white/10" />
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-sm text-indigo-100">
            <Icon size={16} /> {greeting || g.text}
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold leading-tight break-words">{name}</h2>
          {text && <p className="mt-2 text-sm sm:text-base text-indigo-100 max-w-md">{text}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProgressRing({ value = 0, size = 84, stroke = 9, track = "rgba(255,255,255,0.25)", color = "#ffffff", children }) {
  const pct = Math.max(0, Math.min(100, value));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setShown(pct), 120);
    return () => clearTimeout(t);
  }, [pct]);

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * shown) / 100}
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-white">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "indigo", loading }) {
  return (
    <div className="card p-3.5 sm:p-5 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
      <span className={`grid place-items-center w-10 h-10 sm:w-12 sm:h-12 rounded-2xl shrink-0 ${TONES[tone]}`}>
        {Icon && <Icon size={20} />}
      </span>
      <div className="min-w-0">
        {loading ? (
          <div className="h-6 w-10 rounded bg-slate-200 animate-pulse" />
        ) : (
          <p className="font-display text-2xl sm:text-[28px] font-bold leading-none text-slate-900">{value}</p>
        )}
        <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-tight">{label}</p>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5 sm:mb-6">
      <div className="min-w-0">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">{title}</h2>
        {subtitle && <p className="text-sm sm:text-base text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {action && <div className="sm:shrink-0 w-full sm:w-auto">{action}</div>}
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
    <span
      className={`grid place-items-center rounded-full font-display font-bold shrink-0 ${AVATAR_TONES[sum % AVATAR_TONES.length]} ${className}`}
    >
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
      <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-11 pr-10"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 grid place-items-center w-9 h-9 rounded-full text-slate-400 hover:text-slate-600"
          aria-label="Clear search"
        >
          <FiX size={16} />
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon = FiInbox, title, text, action }) {
  return (
    <div className="card text-center py-10 sm:py-14 px-5">
      <div className="relative mx-auto w-44 h-36 mb-4">
        <svg viewBox="0 0 176 144" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <path d="M30 70C20 40 50 14 88 14s62 20 68 56-26 58-68 58S40 100 30 70Z" fill="#eef2ff" />
          <circle cx="30" cy="30" r="5" fill="#c7d2fe" />
          <circle cx="152" cy="44" r="3.5" fill="#a5b4fc" />
          <circle cx="148" cy="116" r="6" fill="#e0e7ff" />
          <circle cx="22" cy="108" r="3" fill="#a5b4fc" />
          <path d="M150 18l2.2 5.8 5.8 2.2-5.8 2.2L150 34l-2.2-5.8-5.8-2.2 5.8-2.2Z" fill="#818cf8" />
          <path d="M34 12l1.6 4.2 4.2 1.6-4.2 1.6L34 23.6l-1.6-4.2-4.2-1.6 4.2-1.6Z" fill="#a5b4fc" />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="grid place-items-center w-16 h-16 rounded-3xl bg-white shadow-lift text-indigo-600 -rotate-6">
            <Icon size={28} />
          </span>
        </div>
      </div>
      <h3 className="text-lg font-bold text-slate-800">{title}</h3>
      {text && <p className="text-sm text-slate-500 mt-1.5 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function CardSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden animate-pulse">
          <div className="h-36 bg-slate-200" />
          <div className="p-4">
            <div className="h-4 w-3/4 bg-slate-200 rounded" />
            <div className="h-3 w-full bg-slate-100 rounded mt-3" />
            <div className="h-3 w-2/3 bg-slate-100 rounded mt-2" />
          </div>
        </div>
      ))}
    </div>
  );
}