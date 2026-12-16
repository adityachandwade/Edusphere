import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiAward, FiEye, FiEyeOff, FiInfo, FiChevronDown, FiUsers } from "react-icons/fi";
import { PageHeader, Avatar, EmptyState, SearchBox } from "../components/ui";
import { CLASS_OPTIONS } from "../utils/accounts";
import { API_URL } from "../apiConfig";

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

const heroBg = {
  background:
    "radial-gradient(120% 140% at 100% 0%, #818cf8 0%, rgba(129,140,248,0) 55%), radial-gradient(90% 120% at 0% 100%, #4338ca 0%, rgba(67,56,202,0) 60%), #4f46e5",
};

const TIER = {
  Gold: "bg-amber-50 text-amber-700",
  Silver: "bg-slate-100 text-slate-600",
  Bronze: "bg-orange-50 text-orange-700",
  Rising: "bg-indigo-50 text-indigo-700",
};
const MEDAL = ["text-amber-500", "text-slate-400", "text-orange-500"];

const TierBadge = ({ tier }) => <span className={`badge ${TIER[tier] || TIER.Rising}`}>{tier}</span>;

function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-2xl bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            value === o.value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function nextTier(score, t) {
  if (score >= t.gold) return null;
  if (score >= t.silver) return { name: "Gold", at: t.gold, from: t.silver };
  if (score >= t.bronze) return { name: "Silver", at: t.silver, from: t.bronze };
  return { name: "Bronze", at: t.bronze, from: 0 };
}

function YouCard({ you, total, rules, periodLabel, busy, onHide }) {
  if (!you) return null;

  if (you.status === "hidden") {
    return (
      <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-2xl bg-slate-100 text-slate-500">
            <FiEyeOff size={20} />
          </span>
          <div>
            <p className="font-semibold text-slate-800">You're hidden from the leaderboard</p>
            <p className="text-sm text-slate-500">Your score is {you.score}. Only your teachers can see it.</p>
          </div>
        </div>
        <button onClick={() => onHide(false)} disabled={busy} className="btn-primary w-full sm:w-auto">
          <FiEye size={16} /> Show me
        </button>
      </div>
    );
  }

  if (you.status === "building") {
    const done = rules.minItems - you.itemsNeeded;
    return (
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <span className="grid place-items-center w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 shrink-0">
            <FiAward size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800">Almost on the board</p>
            <p className="text-sm text-slate-500">
              {periodLabel}: finish {you.itemsNeeded} more graded assignment{you.itemsNeeded === 1 ? "" : "s"} or quiz
              {you.itemsNeeded === 1 ? "" : "zes"} to be ranked.
            </p>
          </div>
        </div>
        <div className="mt-4 flex gap-2">
          {Array.from({ length: rules.minItems }).map((_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-indigo-500" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>
    );
  }

  const nt = nextTier(you.score, rules.tiers);
  const pct = nt ? Math.max(4, Math.min(100, ((you.score - nt.from) / (nt.at - nt.from)) * 100)) : 100;

  return (
    <div className="relative overflow-hidden rounded-[28px] p-5 sm:p-6 text-white shadow-lift" style={heroBg}>
      <span className="pointer-events-none absolute -right-8 -top-10 w-40 h-40 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-5">
        <div className="text-center shrink-0">
          <p className="text-xs text-indigo-100">Your rank</p>
          <p className="font-display text-5xl font-bold leading-none">#{you.rank}</p>
          <p className="mt-1 text-xs text-indigo-100">of {total}</p>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-2xl font-bold">{you.score}</span>
            <span className="text-sm text-indigo-100">points</span>
            <TierBadge tier={you.tier} />
          </div>
          <p className="mt-1 text-sm text-indigo-100">
            {you.toNext > 0 ? `${you.toNext} points to reach #${you.nextRank}` : "You're at the top. Keep it up!"}
          </p>
          {nt && (
            <div className="mt-3">
              <div className="h-1.5 rounded-full bg-white/25 overflow-hidden">
                <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-indigo-100">
                {(nt.at - you.score).toFixed(1)} points to {nt.name}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Podium({ top }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
      {[1, 0, 2].map((i) => {
        const r = top[i];
        if (!r) return <div key={i} />;
        const first = i === 0;
        return (
          <div
            key={i}
            className={`card text-center px-2 ${first ? "pt-6 pb-5" : "py-4"} ${r.isYou ? "ring-2 ring-indigo-500" : ""}`}
          >
            <FiAward className={`mx-auto ${MEDAL[i]}`} size={first ? 28 : 22} />
            <Avatar name={r.name} className={`mx-auto mt-2 ${first ? "w-14 h-14 text-xl" : "w-11 h-11"}`} />
            <p className="mt-2 text-sm font-semibold text-slate-800 truncate">{r.isYou ? "You" : r.name}</p>
            <p className="font-display text-lg font-bold text-slate-900">{r.score}</p>
            <p className="text-xs text-slate-400">#{r.rank}</p>
            <div className="mt-1">
              <TierBadge tier={r.tier} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RankRow({ r }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-3 ${r.isYou ? "bg-indigo-50/70" : ""}`}>
      <span className="w-7 text-center font-display font-bold text-slate-400">{r.rank}</span>
      <Avatar name={r.name} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-800 truncate">{r.isYou ? `${r.name} (you)` : r.name}</span>
        {r.studentClass && <span className="block text-xs text-slate-500 truncate">{r.studentClass}</span>}
      </span>
      <TierBadge tier={r.tier} />
      <span className="w-12 text-right font-display font-bold text-slate-900">{r.score}</span>
    </li>
  );
}

function RulesPanel({ rules, you }) {
  const [open, setOpen] = useState(false);
  const b = you?.breakdown;
  const parts = [
    {
      title: "Quality",
      pts: rules.weights.quality,
      value: b?.quality,
      text: "Your average across graded assignments and quizzes. Until you have a good number of results, it's gently pulled toward 60, so a couple of lucky 100s can't beat steady work.",
    },
    {
      title: "Breadth",
      pts: rules.weights.breadth,
      value: b?.breadth,
      text: `How many courses you're active in. You get full points at ${rules.fullLoad} courses. Joining more doesn't add points, so nobody wins just by enrolling in everything.`,
    },
    {
      title: "Reliability",
      pts: rules.weights.reliability,
      value: b?.reliability,
      text: "Handing work in on time. Late counts half, missing counts zero, and a timed-out quiz counts half. Work that was due before you joined a course never counts against you.",
    },
  ];

  return (
    <div className="card overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center gap-3 px-5 py-4 text-left">
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
          <FiInfo size={18} />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-slate-800">How the score works</span>
          <span className="block text-xs text-slate-500">Out of 100 points, and the same rules for everyone</span>
        </span>
        <FiChevronDown size={18} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-5 pb-5 space-y-4 border-t border-slate-100 pt-4">
          {parts.map((p) => (
            <div key={p.title}>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">
                  {p.title} <span className="text-slate-400 font-normal">· up to {p.pts} points</span>
                </p>
                {p.value != null && <span className="text-sm font-semibold text-indigo-600">{p.value}%</span>}
              </div>
              {p.value != null && (
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-indigo-500" style={{ width: `${p.value}%` }} />
                </div>
              )}
              <p className="mt-1.5 text-xs text-slate-500">{p.text}</p>
            </div>
          ))}
          <ul className="text-xs text-slate-500 space-y-1 list-disc pl-4">
            <li>You appear after {rules.minItems} graded results.</li>
            <li>
              Tiers: Gold {rules.tiers.gold}+, Silver {rules.tiers.silver}+, Bronze {rules.tiers.bronze}+. They depend on
              your score only, so everyone can earn one.
            </li>
            <li>"This month" is the last 30 days, a fresh start for everyone. "All time" counts everything.</li>
            <li>Names show as first name and initial, and you can hide yourself any time.</li>
          </ul>
        </div>
      )}
    </div>
  );
}

function Leaderboard() {
  const role = localStorage.getItem("userRole");
  const isStaff = role === "admin" || role === "instructor";

  const [period, setPeriod] = useState("month");
  const [scope, setScope] = useState("class");
  const [classFilter, setClassFilter] = useState("");
  const [mineOnly, setMineOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { period };
      if (isStaff) {
        if (classFilter) params.class = classFilter;
        if (mineOnly) params.mine = "1";
      } else {
        params.scope = scope;
      }
      const res = await axios.get(`${API_URL}/api/leaderboard`, { params, headers: authHeaders() });
      setData(res.data);
    } catch (err) {
      toast.error("Failed to load the leaderboard");
    } finally {
      setLoading(false);
    }
  }, [period, scope, classFilter, mineOnly, isStaff]);

  useEffect(() => {
    load();
  }, [load]);

  const setHidden = async (hidden) => {
    setBusy(true);
    try {
      await axios.put(`${API_URL}/api/leaderboard/visibility`, { hidden }, { headers: authHeaders() });
      toast.success(hidden ? "You're hidden from the leaderboard" : "You're back on the leaderboard");
      await load();
    } catch (err) {
      toast.error("Could not update that");
    } finally {
      setBusy(false);
    }
  };

  const periodLabel = period === "month" ? "This month" : "All time";
  const where = isStaff
    ? classFilter || "All classes"
    : data?.scope === "class" && data?.className
    ? data.className
    : "All classes";

  const periodControl = (
    <Segmented
      value={period}
      onChange={setPeriod}
      options={[
        { value: "month", label: "This month" },
        { value: "all", label: "All time" },
      ]}
    />
  );

  return (
    <>
      <PageHeader title="Leaderboard" subtitle={`${periodLabel} · ${where}`} />

      {/* ---------- students ---------- */}
      {!isStaff && (
        <>
          <div className="flex flex-wrap gap-3 mb-5">
            {periodControl}
            {data?.className && (
              <Segmented
                value={scope}
                onChange={setScope}
                options={[
                  { value: "class", label: "My class" },
                  { value: "all", label: "Everyone" },
                ]}
              />
            )}
          </div>

          {loading && !data ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-36 rounded-[28px] bg-slate-200" />
              <div className="h-40 rounded-2xl bg-slate-200" />
            </div>
          ) : data?.enabled === false ? (
            <EmptyState icon={FiAward} title="The leaderboard is off right now" text="Your teachers have switched it off for the moment." />
          ) : data ? (
            <div className={`space-y-5 ${loading ? "opacity-60" : ""}`}>
              <YouCard
                you={data.you}
                total={data.total}
                rules={data.rules}
                periodLabel={periodLabel}
                busy={busy}
                onHide={setHidden}
              />

              {data.top.length === 0 ? (
                <EmptyState
                  icon={FiAward}
                  title="No one is ranked yet"
                  text={`Finish ${data.rules.minItems} graded assignments or quizzes to appear. Be the first on the board!`}
                />
              ) : (
                <>
                  <Podium top={data.top} />
                  {data.top.length > 3 && (
                    <ul className="card divide-y divide-slate-100 overflow-hidden">
                      {data.top.slice(3).map((r) => (
                        <RankRow key={`${r.rank}-${r.name}`} r={r} />
                      ))}
                    </ul>
                  )}
                  {data.you?.status === "ranked" && !data.top.some((r) => r.isYou) && (
                    <ul className="card overflow-hidden">
                      <RankRow
                        r={{
                          rank: data.you.rank,
                          name: localStorage.getItem("userName") || "You",
                          studentClass: data.className || "",
                          score: data.you.score,
                          tier: data.you.tier,
                          isYou: true,
                        }}
                      />
                    </ul>
                  )}
                </>
              )}

              <RulesPanel rules={data.rules} you={data.you} />

              {(data.you?.status === "ranked" || data.you?.status === "building") && (
                <button
                  onClick={() => setHidden(true)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
                >
                  <FiEyeOff size={14} /> Hide me from the leaderboard
                </button>
              )}
            </div>
          ) : null}
        </>
      )}

      {/* ---------- instructors and admins ---------- */}
      {isStaff && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-5">
            {periodControl}
            <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="input sm:!w-auto">
              <option value="">All classes</option>
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {role === "instructor" && (
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mineOnly}
                  onChange={(e) => setMineOnly(e.target.checked)}
                  className="accent-indigo-600 w-4 h-4"
                />
                Only my students
              </label>
            )}
            <SearchBox value={query} onChange={setQuery} placeholder="Search a student..." />
          </div>

          {data?.enabled === false && (
            <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
              The leaderboard is switched off for students in System settings. Only staff can see it.
            </div>
          )}

          {loading && !data ? (
            <div className="card p-6 animate-pulse space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : data ? (
            (() => {
              const q = query.trim().toLowerCase();
              const match = (r) => `${r.name} ${r.username || ""}`.toLowerCase().includes(q);
              const rows = data.rows.filter(match);
              const unlisted = data.unlisted.filter(match);

              return (
                <div className={loading ? "opacity-60" : ""}>
                  {rows.length === 0 ? (
                    <EmptyState
                      icon={FiUsers}
                      title="No ranked students"
                      text={`Students appear after ${data.rules.minItems} graded assignments or quizzes in this period.`}
                    />
                  ) : (
                    <div className="card overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="table-cards min-w-full text-sm">
                          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                            <tr>
                              <th className="px-5 py-3 font-semibold">Student</th>
                              <th className="px-5 py-3 font-semibold">Score</th>
                              <th className="px-5 py-3 font-semibold">Quality</th>
                              <th className="px-5 py-3 font-semibold">Breadth</th>
                              <th className="px-5 py-3 font-semibold">Reliability</th>
                              <th className="px-5 py-3 font-semibold">Results</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {rows.map((r) => (
                              <tr key={r._id} className="hover:bg-slate-50/70">
                                <td className="cell-primary px-5 py-3">
                                  <div className="flex items-center gap-3">
                                    <span className="grid place-items-center w-8 h-8 rounded-full bg-slate-100 text-xs font-bold text-slate-600 shrink-0">
                                      {r.rank}
                                    </span>
                                    <Avatar name={r.name} />
                                    <div className="min-w-0">
                                      <p className="font-medium text-slate-800">{r.name}</p>
                                      <p className="text-xs text-slate-500 break-all">
                                        @{r.username}
                                        {r.studentClass ? ` · ${r.studentClass}` : ""}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td data-label="Score" className="px-5 py-3">
                                  <span className="font-display font-bold text-slate-900 mr-2">{r.score}</span>
                                  <TierBadge tier={r.tier} />
                                </td>
                                <td data-label="Quality" className="px-5 py-3 text-slate-600">{r.quality}%</td>
                                <td data-label="Breadth" className="px-5 py-3 text-slate-600">
                                  {r.breadth}% <span className="text-xs text-slate-400">({r.courses} course{r.courses === 1 ? "" : "s"})</span>
                                </td>
                                <td data-label="Reliability" className="px-5 py-3 text-slate-600">{r.reliability}%</td>
                                <td data-label="Results" className="px-5 py-3 text-slate-600">{r.items}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  <p className="mt-3 text-xs text-slate-400">
                    Quality is the adjusted average (pulled toward 60 until there are enough results). Hidden students and
                    students with fewer than {data.rules.minItems} results are listed below.
                  </p>

                  {unlisted.length > 0 && (
                    <details className="card mt-5">
                      <summary className="cursor-pointer px-5 py-4 text-sm font-semibold text-slate-700">
                        Not on the board ({unlisted.length})
                      </summary>
                      <ul className="divide-y divide-slate-100 border-t border-slate-100">
                        {unlisted.map((r) => (
                          <li key={r._id} className="flex items-center gap-3 px-5 py-3">
                            <Avatar name={r.name} />
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium text-slate-800 truncate">{r.name}</span>
                              <span className="block text-xs text-slate-500 truncate">
                                @{r.username}
                                {r.studentClass ? ` · ${r.studentClass}` : ""}
                              </span>
                            </span>
                            <span className="text-xs text-slate-500">{r.score}</span>
                            <span className={`badge ${r.reason === "hidden" ? "bg-slate-100 text-slate-600" : "bg-indigo-50 text-indigo-700"}`}>
                              {r.reason === "hidden" ? "Hidden" : `${r.items}/${data.rules.minItems} results`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              );
            })()
          ) : null}
        </>
      )}
    </>
  );
}

export default Leaderboard;