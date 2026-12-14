import React, { useEffect, useState } from "react";
import axios from "axios";
import { FiFolder, FiDownload } from "react-icons/fi";
import { fileMeta, formatSize } from "../utils/files";
import { API_URL, assetUrl } from "../apiConfig";

export default function CourseMaterials({ courseId }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/materials/course/${courseId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => setItems(res.data))
      .catch(() => setItems([]));
  }, [courseId]);

  if (items === null) {
    return <div className="card p-6 mt-6 animate-pulse h-28" />;
  }

  return (
    <div className="card p-5 sm:p-6 mt-6">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-4">
        <FiFolder className="text-indigo-600" /> Study material
      </h3>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500">Your instructor hasn't added any notes yet.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((m) => {
            const { Icon, tone } = fileMeta(m.fileExt);
            return (
              <li key={m._id}>
                <a
                  href={assetUrl(m.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
                >
                  <span className={`grid place-items-center w-10 h-10 rounded-xl shrink-0 ${tone}`}>
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-slate-800 truncate">{m.title}</span>
                    <span className="block text-xs text-slate-500">
                      {(m.fileExt || "").toUpperCase()}
                      {m.size ? ` · ${formatSize(m.size)}` : ""} · {new Date(m.createdAt).toLocaleDateString()}
                    </span>
                  </span>
                  <FiDownload size={16} className="text-slate-400 shrink-0" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}