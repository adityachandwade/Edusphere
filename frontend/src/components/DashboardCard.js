import React from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight } from "react-icons/fi";
import { assetUrl } from "../apiConfig";

function DashboardCard({
  title,
  description,
  route,
  count,
  icon: Icon,
  thumbnail,
  videoUrl,
  resourceLink,
  filePath,
}) {
  const navigate = useNavigate();

  const handleClick = (e) => {
    if (["BUTTON", "A", "VIDEO"].includes(e.target.tagName)) return;
    if (route) navigate(route);
  };

  return (
    <div
      onClick={handleClick}
      className={`card p-5 flex flex-col transition-all duration-200 ${
        route ? "cursor-pointer hover:shadow-md hover:-translate-y-0.5 hover:border-indigo-200" : ""
      }`}
    >
      {thumbnail && (
        <img src={thumbnail} alt={title} className="w-full h-32 object-cover rounded-xl mb-4" />
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600">
              <Icon size={20} />
            </span>
          )}
          <h3 className="text-base font-semibold text-slate-800">{title}</h3>
        </div>
        {count !== undefined && <span className="badge bg-indigo-50 text-indigo-700">{count}</span>}
      </div>

      {description && <p className="hidden sm:block text-sm text-slate-500 mt-3 line-clamp-3">{description}</p>}

      {videoUrl && (
        <video controls className="mt-3 w-full rounded-xl">
          <source src={videoUrl} type="video/mp4" />
        </video>
      )}
      {resourceLink && (
        <a href={resourceLink} target="_blank" rel="noopener noreferrer" className="mt-2 text-sm text-indigo-600 hover:underline">
          View resource
        </a>
      )}
      {filePath && (
        <a href={assetUrl(filePath)} target="_blank" rel="noopener noreferrer" className="mt-2 text-sm text-emerald-600 hover:underline">
          Download file
        </a>
      )}

      {route && (
        <div className="mt-4 flex items-center gap-1 text-sm font-medium text-indigo-600">
          Open <FiArrowRight size={16} />
        </div>
      )}
    </div>
  );
}

export default DashboardCard;