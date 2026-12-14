import { FiFileText, FiMonitor, FiGrid, FiFile, FiImage } from "react-icons/fi";

const DOC = { Icon: FiFileText, tone: "bg-sky-50 text-sky-600" };
const SHEET = { Icon: FiGrid, tone: "bg-emerald-50 text-emerald-600" };
const SLIDES = { Icon: FiMonitor, tone: "bg-amber-50 text-amber-600" };
const PICTURE = { Icon: FiImage, tone: "bg-violet-50 text-violet-600" };

const MAP = {
  pdf: { Icon: FiFileText, tone: "bg-rose-50 text-rose-600" },
  doc: DOC,
  docx: DOC,
  ppt: SLIDES,
  pptx: SLIDES,
  xls: SHEET,
  xlsx: SHEET,
  png: PICTURE,
  jpg: PICTURE,
  jpeg: PICTURE,
  txt: { Icon: FiFile, tone: "bg-slate-100 text-slate-600" },
};

export const fileMeta = (ext) =>
  MAP[String(ext || "").toLowerCase().replace(".", "")] || { Icon: FiFile, tone: "bg-slate-100 text-slate-600" };

export const formatSize = (bytes) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};