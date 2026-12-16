import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { FiAward, FiChevronRight } from "react-icons/fi";
import { API_URL } from "../apiConfig";

export default function RankCard() {
  const [d, setD] = useState(undefined);

  useEffect(() => {
    axios
      .get(`${API_URL}/api/leaderboard`, {
        params: { period: "month", scope: "class" },
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      })
      .then((res) => setD(res.data))
      .catch(() => setD(null));
  }, []);

  if (d === undefined) return <div className="card h-[76px] animate-pulse" />;
  if (!d || d.enabled === false || !d.you || d.you.status === "hidden") return null;

  const you = d.you;
  const title =
    you.status === "ranked"
      ? `You're #${you.rank} of ${d.total}`
      : "Join the leaderboard";
  const subtitle =
    you.status === "ranked"
      ? `${d.className || "All classes"} this month · ${you.score} points · ${you.tier}`
      : `Finish ${you.itemsNeeded} more graded task${you.itemsNeeded === 1 ? "" : "s"} this month to be ranked`;

  return (
    <Link to="/leaderboard" className="card-press p-4 flex items-center gap-4">
      <span className="grid place-items-center w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 shrink-0">
        <FiAward size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-slate-900">{title}</span>
        <span className="block text-sm text-slate-500 truncate">{subtitle}</span>
      </span>
      <FiChevronRight className="text-slate-300 shrink-0" size={20} />
    </Link>
  );
}