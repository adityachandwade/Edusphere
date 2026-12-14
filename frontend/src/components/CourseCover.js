import React from "react";
import {
  FiBookOpen, FiZap, FiDroplet, FiActivity, FiFeather, FiMessageCircle, FiClock,
  FiGlobe, FiTrendingUp, FiCode, FiAperture, FiFlag, FiMusic,
} from "react-icons/fi";

const PALETTES = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-rose-400 to-pink-500",
  "from-fuchsia-500 to-purple-500",
];

// the first match wins, so specific subjects come before general ones
const SUBJECTS = [
  { re: /math|algebra|geometr|calculus|trigon|arithmetic|statistic/i, glyph: "π" },
  { re: /physic|mechanic|optic|electric|magnet/i, icon: FiZap },
  { re: /chem/i, icon: FiDroplet },
  { re: /biolog|botany|zoolog|life science|human body/i, icon: FiActivity },
  { re: /comput|coding|program|\bit\b|python|java|web/i, icon: FiCode },
  { re: /english|grammar|literature|writing/i, icon: FiFeather },
  { re: /hindi|marathi|sanskrit|urdu|gujarati|language/i, icon: FiMessageCircle },
  { re: /histor/i, icon: FiClock },
  { re: /geograph/i, icon: FiGlobe },
  { re: /econom|commerce|account|business|finance/i, icon: FiTrendingUp },
  { re: /civics|politic|polity|constitution|social/i, icon: FiFlag },
  { re: /music|art|drawing/i, icon: FiMusic },
  { re: /science|evs/i, icon: FiAperture },
];

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function CourseCover({ title = "", className = "h-36" }) {
  const palette = PALETTES[hash(title) % PALETTES.length];
  const subject = SUBJECTS.find((s) => s.re.test(title));
  const Icon = subject?.icon || FiBookOpen;

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${palette} ${className}`} aria-hidden="true">
      <span className="absolute -right-6 -bottom-8 w-40 h-40 rounded-full bg-white/15" />
      <span className="absolute -left-8 -top-10 w-28 h-28 rounded-full bg-white/10" />
      <div className="relative h-full grid place-items-center text-white">
        {subject?.glyph ? (
          <span className="text-5xl font-semibold leading-none">{subject.glyph}</span>
        ) : (
          <Icon size={44} />
        )}
      </div>
    </div>
  );
}