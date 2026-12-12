import { API_URL } from "../apiConfig";
import React from "react";
import { useNavigate } from "react-router-dom";

function DashboardCard({
  title,
  description,
  route,
  count,
  thumbnail,
  videoUrl,       // 👈 new
  resourceLink,   // 👈 new
  filePath        // 👈 new
}) {
  const navigate = useNavigate();

  const handleClick = (e) => {
    // don’t trigger navigation if clicking on a link or button
    if (e.target.tagName === "BUTTON" || e.target.tagName === "A" || e.target.tagName === "VIDEO") return;
    if (route) navigate(route);
  };

  return (
    <div
      onClick={handleClick}
      className="cursor-pointer bg-white p-5 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative transform hover:-translate-y-1 hover:scale-105"
    >
      {thumbnail && (
        <img
          src={thumbnail}
          alt={title}
          className="w-full h-32 object-cover rounded-lg mb-4"
        />
      )}

      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        {count !== undefined && (
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full font-bold text-sm">
            {count}
          </span>
        )}
      </div>

      {description && (
        <p className="text-gray-500 text-sm line-clamp-3">{description}</p>
      )}

      {/* 👇 show uploaded content */}
      {videoUrl && (
        <video controls className="mt-3 w-full rounded-lg">
          <source src={videoUrl} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      )}

      {resourceLink && (
        <a
          href={resourceLink}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 text-blue-600 hover:underline"
        >
          View Resource
        </a>
      )}

      {filePath && (
        <a
          href={`${API_URL}/${filePath}`} // adjust if different
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 text-green-600 hover:underline"
        >
          Download File
        </a>
      )}

      {route && (
        <div className="mt-4 text-right">
          <span className="text-blue-500 font-medium hover:underline">
            Go →
          </span>
        </div>
      )}
    </div>
  );
}

export default DashboardCard;
