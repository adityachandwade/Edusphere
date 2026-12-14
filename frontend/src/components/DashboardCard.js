import React from "react";
import { useNavigate } from "react-router-dom";
import { TONES } from "./ui";

function DashboardCard({ title, description, route, count, icon: Icon, tone = "indigo" }) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => route && navigate(route)}
      onKeyDown={(e) => {
        if (route && e.key === "Enter") navigate(route);
      }}
      role={route ? "link" : undefined}
      tabIndex={route ? 0 : undefined}
      className={`${route ? "card-press" : "card"} p-4 sm:p-5 min-w-0 flex flex-col gap-3`}
    >
      <div className="flex items-start justify-between gap-2">
        {Icon && (
          <span className={`grid place-items-center w-11 h-11 rounded-2xl shrink-0 ${TONES[tone]}`}>
            <Icon size={22} />
          </span>
        )}
        {count !== undefined && (
          <span className="badge bg-slate-100 text-slate-600 shrink-0">{count}</span>
        )}
      </div>

      <div className="min-w-0">
        <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug break-words">{title}</h3>
        {description && (
          <p className="hidden sm:block text-sm text-slate-500 mt-1 line-clamp-2">{description}</p>
        )}
      </div>
    </div>
  );
}

export default DashboardCard;