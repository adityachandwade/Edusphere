import React, { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "../apiConfig";

const STORY = [
  "Once, in a hill town called Sphere, there was a library with one very sleepy lamp.",
  "Every night the lamp dozed off, and every morning a student would knock and whisper, “Time to wake up.”",
  "The lamp yawned, stretched out its golden light, and slowly, slowly, began to glow.",
  "Aarav, who always came early, waited outside. “Good lamps take a minute,” his teacher said. “So do good ideas.”",
  "Soon the first shelf lit up, then the second, then every book on the hill.",
  "And the students who waited found something better than a bright lamp: the best seat in the room.",
  "Almost there… your lesson is waking up too.",
];

const STEP_MS = 7000;
const SHOW_AFTER_MS = 1500;
const LONG_WAIT_MS = 150000;
const RECHECK_AFTER_MS = 8 * 60 * 1000;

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

export default function ServerWake() {
  const [phase, setPhase] = useState("checking"); // checking | waking | ready | done
  const [step, setStep] = useState(0);
  const [long, setLong] = useState(false);
  const runId = useRef(0);
  const lastOk = useRef(0);
  const overlayShown = useRef(false);

  const check = useCallback(async () => {
    const myRun = ++runId.current;
    const startedAt = Date.now();
    overlayShown.current = false;
    setPhase("checking");
    setStep(0);
    setLong(false);

    const showTimer = setTimeout(() => {
      if (runId.current === myRun) {
        overlayShown.current = true;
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
      setTimeout(() => {
        if (runId.current === myRun) setPhase("done");
      }, 1200);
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

  // move the story along
  useEffect(() => {
    if (phase !== "waking") return undefined;
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STORY.length - 1)), STEP_MS);
    return () => clearInterval(timer);
  }, [phase]);

  if (phase !== "waking" && phase !== "ready") return null;

  const centre = localStorage.getItem("centreName") || "EduSphere";

  return (
    <div className="fixed inset-0 z-[100] bg-slate-50 overflow-y-auto" role="status" aria-live="polite">
      <div className="min-h-full flex flex-col items-center justify-center px-6 py-10 text-center">
        <div className="wake-float grid place-items-center w-20 h-20 rounded-3xl bg-indigo-600 text-white text-3xl font-bold shadow-lg">
          {centre.charAt(0).toUpperCase()}
        </div>

        <h1 className="mt-6 text-xl font-semibold text-slate-800">
          {phase === "ready" ? "All set!" : `Waking up ${centre}...`}
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-xs">
          {long
            ? "This is taking longer than usual. Check your connection, or try again in a moment."
            : "The server takes a short nap when no one's around. It's usually ready in under a minute."}
        </p>

        <div className="mt-6 w-full max-w-sm h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div className="wake-bar h-full w-1/3 rounded-full bg-indigo-500" />
        </div>

        <div className="mt-10 w-full max-w-md min-h-[150px]">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
            A short story while you wait
          </p>
          <p key={step} className="fade-up mt-3 text-lg leading-relaxed text-slate-700">
            {STORY[step]}
          </p>
          <div className="mt-4 flex justify-center gap-1.5">
            {STORY.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === step ? "w-5 bg-indigo-500" : "w-1.5 bg-slate-300"}`}
              />
            ))}
          </div>
        </div>

        {long && (
          <button onClick={check} className="btn-secondary mt-6">
            Try again
          </button>
        )}
      </div>
    </div>
  );
}