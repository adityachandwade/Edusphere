import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiBookOpen } from "react-icons/fi";
import { assetUrl } from "../apiConfig";
import { Avatar } from "./ui";

export default function CourseCard({ course, footer, to }) {
  const navigate = useNavigate();
  const [broken, setBroken] = useState(false);
  const thumb = assetUrl(course.thumbnail);
  const instructor = course.instructorId?.name;

  const handleClick = (e) => {
    if (!to) return;
    if (e.target.closest("button, a, input, select, textarea, label")) return;
    navigate(to);
  };

  return (
    <div
      onClick={handleClick}
      onKeyDown={(e) => {
        if (to && e.target === e.currentTarget && e.key === "Enter") navigate(to);
      }}
      role={to ? "link" : undefined}
      tabIndex={to ? 0 : undefined}
      className={`card overflow-hidden flex flex-col transition-all duration-200 hover:shadow-md ${
        to ? "cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]" : ""
      }`}
    >
      <div className="h-40 bg-gradient-to-br from-indigo-100 via-violet-100 to-sky-100">
        {thumb && !broken ? (
          <img
            src={thumb}
            alt={course.title}
            onError={() => setBroken(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-indigo-300">
            <FiBookOpen size={40} />
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-slate-800 line-clamp-1">{course.title}</h3>
        <p className="text-sm text-slate-500 mt-1 line-clamp-2 min-h-[2.5rem]">{course.description}</p>

        {instructor && (
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
            <Avatar name={instructor} className="w-6 h-6 text-xs" />
            {instructor}
          </div>
        )}

        {footer && <div className="mt-auto pt-4">{footer}</div>}
      </div>
    </div>
  );
}