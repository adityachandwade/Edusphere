import { FiZap, FiDroplet, FiActivity, FiBookOpen } from "react-icons/fi";

export const SUBJECT_LIST = ["Mathematics", "Physics", "Chemistry", "Biology"];
export const SUBJECT_CHOICES = [...SUBJECT_LIST, "Other"];

export const SUBJECT_META = {
  Mathematics: { glyph: "π", palette: "from-indigo-500 to-violet-500", tile: "bg-violet-50 text-violet-600", chip: "bg-violet-50 text-violet-700" },
  Physics: { Icon: FiZap, palette: "from-amber-400 to-orange-500", tile: "bg-amber-50 text-amber-600", chip: "bg-amber-50 text-amber-700" },
  Chemistry: { Icon: FiDroplet, palette: "from-emerald-500 to-teal-500", tile: "bg-emerald-50 text-emerald-600", chip: "bg-emerald-50 text-emerald-700" },
  Biology: { Icon: FiActivity, palette: "from-rose-400 to-pink-500", tile: "bg-rose-50 text-rose-600", chip: "bg-rose-50 text-rose-700" },
  Other: { Icon: FiBookOpen, palette: "from-sky-500 to-indigo-500", tile: "bg-sky-50 text-sky-600", chip: "bg-sky-50 text-sky-700" },
};