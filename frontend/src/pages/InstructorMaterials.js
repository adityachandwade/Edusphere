import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiArrowLeft, FiUploadCloud, FiTrash2, FiFolder } from "react-icons/fi";
import { PageHeader, EmptyState } from "../components/ui";
import { fileMeta, formatSize } from "../utils/files";
import { API_URL, assetUrl } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg";

function InstructorMaterials() {
  const { courseId } = useParams();
  const confirm = useConfirm();
  const token = localStorage.getItem("token");

  const [courseTitle, setCourseTitle] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/courses/${courseId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setCourseTitle((res.data.course || res.data).title || ""))
      .catch(() => {});
  }, [courseId, token]);

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/materials/course/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems(res.data);
    } catch (err) {
      toast.error("Failed to load the files");
    } finally {
      setLoading(false);
    }
  }, [courseId, token]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePick = (e) => {
    const f = e.target.files[0];
    if (!f) return setFile(null);
    const ext = `.${f.name.split(".").pop().toLowerCase()}`;
    if (!ACCEPT.split(",").includes(ext)) {
      toast.error("Use PDF, Word, PowerPoint, Excel, text or image files");
      setFileKey((k) => k + 1);
      return setFile(null);
    }
    if (f.size > MAX_BYTES) {
      toast.error("That file is too large (max 10 MB)");
      setFileKey((k) => k + 1);
      return setFile(null);
    }
    setFile(f);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error("Choose a file first");

    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", title);

    setUploading(true);
    setProgress(0);
    try {
      await axios.post(`${API_URL}/api/materials/course/${courseId}`, fd, {
        headers: { Authorization: `Bearer ${token}` },
        onUploadProgress: (ev) => setProgress(Math.round((ev.loaded * 100) / (ev.total || 1))),
      });
      toast.success("File uploaded");
      setTitle("");
      setFile(null);
      setFileKey((k) => k + 1);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (m) => {
    if (!(await confirm({ title: `Delete "${m.title}"?`, message: "Students will no longer see this file.", confirmLabel: "Delete", danger: true }))) return;
    try {
      await axios.delete(`${API_URL}/api/materials/${m._id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("File deleted");
      setItems((prev) => prev.filter((x) => x._id !== m._id));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete");
    }
  };

  return (
    <>
      <Link to="/instructor/courses" className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-slate-500 hover:text-slate-800">
        <FiArrowLeft size={16} /> My courses
      </Link>

      <PageHeader title="Study material" subtitle={courseTitle || "Upload notes for your students."} />

      <form onSubmit={handleUpload} className="card p-5 sm:p-6 mb-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title (optional)</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="e.g. Chapter 3 notes"
            className="input"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">File</label>
          <input
            key={fileKey}
            type="file"
            accept={ACCEPT}
            onChange={handlePick}
            className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />
          <p className="text-xs text-slate-400 mt-1.5">
            PDF, Word, PowerPoint, Excel, text or images. Up to 10 MB each.
          </p>
        </div>

        {uploading && (
          <div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full bg-indigo-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-slate-500 mt-1">Uploading… {progress}%</p>
          </div>
        )}

        <button type="submit" disabled={uploading || !file} className="btn-primary w-full sm:w-auto">
          <FiUploadCloud size={16} /> {uploading ? "Uploading..." : "Upload"}
        </button>
      </form>

      {loading ? (
        <div className="card p-6 animate-pulse h-32" />
      ) : items.length === 0 ? (
        <EmptyState icon={FiFolder} title="No files yet" text="Upload your first notes and enrolled students will see them on the course page." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((m) => {
            const { Icon, tone } = fileMeta(m.fileExt);
            return (
              <div key={m._id} className="flex items-center gap-3 p-4">
                <span className={`grid place-items-center w-10 h-10 rounded-xl shrink-0 ${tone}`}>
                  <Icon size={18} />
                </span>
                <a
                  href={assetUrl(m.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1"
                >
                  <span className="block text-sm font-medium text-slate-800 truncate hover:text-indigo-600">{m.title}</span>
                  <span className="block text-xs text-slate-500">
                    {(m.fileExt || "").toUpperCase()}
                    {m.size ? ` · ${formatSize(m.size)}` : ""} · {new Date(m.createdAt).toLocaleDateString()}
                  </span>
                </a>
                <button
                  onClick={() => handleDelete(m)}
                  className="grid place-items-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors shrink-0"
                  aria-label={`Delete ${m.title}`}
                >
                  <FiTrash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default InstructorMaterials;