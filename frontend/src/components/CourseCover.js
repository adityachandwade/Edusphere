import React from "react";
import { FiBookOpen } from "react-icons/fi";
import { SUBJECT_META } from "../utils/subjects";

const PALETTES = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-rose-400 to-pink-500",
  "from-fuchsia-500 to-purple-500",
];

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const infer = (title) =>
  /math|algebra|geometr|calculus|trigon|arithmetic|statistic/i.test(title)
    ? "Mathematics"
    : /physic|mechanic|optic|electric|magnet/i.test(title)
    ? "Physics"
    : /chem/i.test(title)
    ? "Chemistry"
    : /biolog|botany|zoolog/i.test(title)
    ? "Biology"
    : null;

export default function CourseCover({ title = "", subject, className = "h-36" }) {
  const key = subject && subject !== "Other" ? subject : infer(title);
  const meta = key ? SUBJECT_META[key] : null;
  const palette = meta ? meta.palette : PALETTES[hash(title) % PALETTES.length];
  const Icon = meta?.Icon || FiBookOpen;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${palette} ${className}`} aria-hidden="true">
      <span className="absolute -right-6 -bottom-8 w-40 h-40 rounded-full bg-white/15" />
      <span className="absolute -left-8 -top-10 w-28 h-28 rounded-full bg-white/10" />
      <div className="relative h-full grid place-items-center text-white">
        {meta?.glyph ? <span className="text-5xl font-semibold leading-none">{meta.glyph}</span> : <Icon size={44} />}
      </div>
    </div>
  );
}