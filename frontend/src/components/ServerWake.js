import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiHash, FiZap, FiDroplet, FiActivity, FiStar, FiCpu, FiHelpCircle, FiPause, FiPlay, FiArrowRight,
} from "react-icons/fi";
import { API_URL } from "../apiConfig";
import { WAKE_ITEMS } from "../utils/wakeStories";

const SUBJECT = {
  Maths: { Icon: FiHash, chip: "bg-violet-400/20 text-violet-200" },
  Physics: { Icon: FiZap, chip: "bg-amber-400/20 text-amber-200" },
  Chemistry: { Icon: FiDroplet, chip: "bg-emerald-400/20 text-emerald-200" },
  Biology: { Icon: FiActivity, chip: "bg-rose-400/20 text-rose-200" },
  Space: { Icon: FiStar, chip: "bg-sky-400/20 text-sky-200" },
  Computing: { Icon: FiCpu, chip: "bg-cyan-400/20 text-cyan-200" },
  Puzzle: { Icon: FiHelpCircle, chip: "bg-pink-400/20 text-pink-200" },
};

const SYMBOLS = ["H₂O", "π", "∑", "E=mc²", "Δ", "√", "∞", "CO₂", "θ", "F=ma", "∫", "NaCl", "x²", "DNA"];
const STATUS = [
  "The server takes a short nap when no one's around",
  "Warming up the engines",
  "Sharpening the pencils",
  "Dusting off the chalkboard",
  "Almost there, thanks for waiting",
];

const SHOW_AFTER_MS = 1500;
const LONG_WAIT_MS = 150000;
const RECHECK_AFTER_MS = 8 * 60 * 1000;
const AUTO_CONTINUE_S = 6;

async function ping() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${API_URL}/api/health`, { signal: ctrl.signal, cache: "no-store" });
    return res.ok;
  } catch (e) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem("wakeSeen")) || [];
  } catch (e) {
    return [];
  }
};

const markSeen = (id) => {
  try {
    const next = [...readSeen().filter((x) => x !== id), id].slice(-30);
    localStorage.setItem("wakeSeen", JSON.stringify(next));
  } catch (e) {
    // ignore
  }
};

// stories not seen recently come first, in a fresh random order every time
const buildQueue = () => {
  const seen = new Set(readSeen());
  const idx = WAKE_ITEMS.map((_, i) => i);
  return [
    ...shuffle(idx.filter((i) => !seen.has(WAKE_ITEMS[i].id))),
    ...shuffle(idx.filter((i) => seen.has(WAKE_ITEMS[i].id))),
  ];
};

// longer stories get more time to read
const durationFor = (item) => {
  if (item.kind === "puzzle") return 24000;
  const words = `${item.x} ${item.f || ""}`.split(/\s+/).length;
  return Math.min(26000, Math.max(12000, 5000 + words * 330));
};

function Atom({ letter, reduce }) {
  const orbit = (deg, dur) => (
    <g transform={`rotate(${deg} 60 60)`}>
      <ellipse cx="60" cy="60" rx="50" ry="18" fill="none" stroke="rgba(165,180,252,0.55)" strokeWidth="1.5" />
      <circle r="4.5" fill="#ffffff" cx={reduce ? 110 : undefined} cy={reduce ? 60 : undefined}>
        {!reduce && (
          <animateMotion dur={`${dur}s`} repeatCount="indefinite" path="M110,60 A50,18 0 1,1 10,60 A50,18 0 1,1 110,60" />
        )}
      </circle>
    </g>
  );

  return (
    <svg
      viewBox="0 0 120 120"
      width="132"
      height="132"
      aria-hidden="true"
      style={{ filter: "drop-shadow(0 0 18px rgba(129,140,248,0.65))" }}
    >
      {orbit(0, 2.6)}
      {orbit(60, 3.2)}
      {orbit(120, 3.9)}
      <circle cx="60" cy="60" r="14" fill="#6366f1" />
      <text x="60" y="60" textAnchor="middle" dominantBaseline="central" fill="#ffffff" fontSize="15" fontWeight="700">
        {letter}
      </text>
    </svg>
  );
}

export default function ServerWake() {
  const [phase, setPhase] = useState("checking"); // checking | waking | ready | done
  const [long, setLong] = useState(false);
  const [queue, setQueue] = useState([]);
  const [pos, setPos] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [waitedS, setWaitedS] = useState(0);
  const [autoLeft, setAutoLeft] = useState(null);

  const runId = useRef(0);
  const lastOk = useRef(0);
  const overlayShown = useRef(false);

  const reduceMotion = useMemo(
    () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const check = useCallback(async () => {
    const myRun = ++runId.current;
    const startedAt = Date.now();
    overlayShown.current = false;
    setPhase("checking");
    setLong(false);
    setAutoLeft(null);

    const showTimer = setTimeout(() => {
      if (runId.current === myRun) {
        overlayShown.current = true;
        setQueue(buildQueue());
        setPos(0);
        setElapsed(0);
        setPaused(false);
        setRevealed(false);
        setWaitedS(0);
        setPhase("waking");
      }
    }, SHOW_AFTER_MS);

    while (runId.current === myRun) {
      if (await ping()) break;
      if (Date.now() - startedAt > LONG_WAIT_MS) setLong(true);
      await wait(2500);
    }

    clearTimeout(showTimer);
    if (runId.current !== myRun) return;

    lastOk.current = Date.now();
    if (overlayShown.current) {
      setPhase("ready");
      setAutoLeft(AUTO_CONTINUE_S);
    } else {
      setPhase("done");
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  // coming back to the tab after a while: the server may have gone to sleep
  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        lastOk.current !== 0 &&
        Date.now() - lastOk.current > RECHECK_AFTER_MS
      ) {
        check();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  const item = queue.length ? WAKE_ITEMS[queue[pos % queue.length]] : null;
  const itemId = item ? item.id : null;
  const active = phase === "waking" || phase === "ready";

  const advance = useCallback(() => {
    setPos((p) => p + 1);
    setElapsed(0);
    setRevealed(false);
  }, []);

  // reading clock
  useEffect(() => {
    if (!active || paused) return undefined;
    const t = setInterval(() => setElapsed((e) => e + 100), 100);
    return () => clearInterval(t);
  }, [active, paused]);

  useEffect(() => {
    if (item && elapsed >= durationFor(item)) advance();
  }, [elapsed, item, advance]);

  useEffect(() => {
    if (itemId) markSeen(itemId);
  }, [itemId]);

  // seconds waited (drives the status line)
  useEffect(() => {
    if (phase !== "waking") return undefined;
    const t = setInterval(() => setWaitedS((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // "Open" countdown once the server is ready
  useEffect(() => {
    if (phase !== "ready" || autoLeft === null) return undefined;
    if (autoLeft <= 0) {
      setPhase("done");
      return undefined;
    }
    const t = setTimeout(() => setAutoLeft((n) => (n === null ? null : n - 1)), 1000);
    return () => clearTimeout(t);
  }, [phase, autoLeft]);

  if (!active || !item) return null;

  const centre = localStorage.getItem("centreName") || "EduSphere";
  const meta = SUBJECT[item.s] || SUBJECT.Maths;
  const MetaIcon = meta.Icon;
  const puzzle = item.kind === "puzzle";
  const ready = phase === "ready";
  const statusText = STATUS[Math.floor(waitedS / 6) % STATUS.length];

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-gradient-to-b from-indigo-950 via-indigo-900 to-violet-950 text-white"
      role="status"
      aria-live="polite"
    >
      {!reduceMotion && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {SYMBOLS.map((s, i) => (
            <span
              key={s}
              className="wake-drift absolute select-none font-display font-semibold text-white/20"
              style={{
                left: `${((i * 37) % 90) + 3}%`,
                bottom: "-12%",
                fontSize: `${16 + (i % 4) * 6}px`,
                animationDuration: `${16 + (i % 5) * 4}s`,
                animationDelay: `${-(i * 2.3)}s`,
              }}
            >
              {s}
            </span>
          ))}
        </div>
      )}

      <div className="relative min-h-full flex flex-col items-center px-5 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <Atom letter={centre.charAt(0).toUpperCase()} reduce={reduceMotion} />

        <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-center">
          {ready ? "Your lesson is ready" : `Waking up ${centre}`}
        </h1>
        <p className="mt-1.5 text-sm text-indigo-200 text-center max-w-sm min-h-[1.25rem]">
          {long
            ? "This is taking longer than usual. Check your connection, or try again."
            : ready
            ? "Thanks for waiting. Finish your story if you like."
            : statusText}
        </p>

        <div className="mt-5 w-full max-w-sm h-1.5 rounded-full bg-white/10 overflow-hidden">
          {ready ? (
            <div className="h-full w-full rounded-full bg-emerald-400" />
          ) : (
            <div className="wake-bar h-full w-1/3 rounded-full bg-indigo-300" />
          )}
        </div>

        {/* story card */}
        <div className="mt-7 w-full max-w-md rounded-3xl border border-white/15 bg-white/10 backdrop-blur-xl p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${meta.chip}`}>
              <MetaIcon size={13} /> {item.s}
            </span>
            <span className="text-xs text-indigo-200">While you wait</span>
          </div>

          <div key={pos} className="fade-up">
            <h2 className="mt-4 font-display text-xl font-bold leading-snug">{item.t}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-indigo-50">{item.x}</p>

            {puzzle ? (
              revealed ? (
                <div className="mt-4 rounded-2xl bg-emerald-400/15 border border-emerald-300/30 px-4 py-3 text-sm text-emerald-100">
                  <span className="font-semibold text-white">Answer: </span>
                  {item.a}
                </div>
              ) : (
                <button
                  onClick={() => setRevealed(true)}
                  className="mt-4 rounded-2xl bg-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/25 active:scale-[0.97] transition-all"
                >
                  Show answer
                </button>
              )
            ) : (
              item.f && (
                <div className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm text-indigo-100">
                  <span className="font-semibold text-white">Did you know? </span>
                  {item.f}
                </div>
              )
            )}
          </div>

          <div className="mt-5 h-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-white/70"
              style={{ width: `${Math.min(100, (elapsed / durationFor(item)) * 100)}%`, transition: "width 0.1s linear" }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <button
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-indigo-100 hover:bg-white/10"
            >
              {paused ? <FiPlay size={15} /> : <FiPause size={15} />}
              {paused ? "Resume" : "Pause"}
            </button>
            <button
              onClick={advance}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold hover:bg-white/25 active:scale-[0.97] transition-all"
            >
              Next story <FiArrowRight size={15} />
            </button>
          </div>
        </div>

        {ready && (
          <div className="mt-6 w-full max-w-md flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => setPhase("done")}
              className="flex-1 rounded-2xl bg-white px-5 py-3 font-semibold text-indigo-700 active:scale-[0.98] transition-all"
            >
              Open {centre}
              {autoLeft !== null ? ` (${autoLeft})` : ""}
            </button>
            {autoLeft !== null && (
              <button
                onClick={() => setAutoLeft(null)}
                className="rounded-2xl border border-white/25 px-5 py-3 font-semibold text-white hover:bg-white/10"
              >
                Keep reading
              </button>
            )}
          </div>
        )}

        {long && !ready && (
          <button onClick={check} className="mt-6 rounded-2xl bg-white/15 px-5 py-3 font-semibold hover:bg-white/25">
            Try again
          </button>
        )}

        <p className="mt-8 text-center text-xs text-indigo-300/80 max-w-xs">
          Free servers nap when it's quiet. It's usually ready in under a minute.
        </p>
      </div>
    </div>
  );
}