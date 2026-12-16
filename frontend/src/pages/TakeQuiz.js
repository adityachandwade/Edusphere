import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiArrowLeft, FiCheckCircle, FiXCircle, FiClock, FiX, FiGrid } from "react-icons/fi";
import MathText, { QuestionImage } from "../components/MathText";
import { API_URL } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

const LEAVE_MESSAGE =
  "You're in the middle of a quiz. Your answers are saved on this device, but the timer keeps running. Leave anyway?";

const scoreColor = (pct) => (pct >= 75 ? "#10b981" : pct >= 50 ? "#f59e0b" : "#f43f5e");

const shuffled = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const layoutOk = (layout, qs) =>
  layout &&
  Array.isArray(layout.qOrder) &&
  layout.qOrder.length === qs.length &&
  Array.isArray(layout.oOrder) &&
  layout.oOrder.length === qs.length &&
  layout.oOrder.every((o, i) => Array.isArray(o) && o.length === qs[i].options.length);

const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

function Ring({ pct }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg width="128" height="128" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
      <circle
        cx="64" cy="64" r={r} fill="none" stroke={scoreColor(pct)} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100} transform="rotate(-90 64 64)"
      />
      <text x="64" y="64" textAnchor="middle" dominantBaseline="central" className="fill-slate-800" fontSize="26" fontWeight="700">
        {pct}%
      </text>
    </svg>
  );
}

function BackLink() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const handle = async (e) => {
    if (!window.__quizInProgress) return;
    e.preventDefault();
    const ok = await confirm({
      title: "Leave this quiz?",
      message: LEAVE_MESSAGE,
      confirmLabel: "Leave quiz",
      danger: true,
    });
    if (ok) navigate("/quizzes");
  };
  return (
    <Link
      to="/quizzes"
      onClick={handle}
      className="inline-flex items-center gap-2 min-h-[44px] text-sm font-medium text-slate-500 hover:text-slate-800"
    >
      <FiArrowLeft size={16} /> All quizzes
    </Link>
  );
}

const back = <BackLink />;

function TakeQuiz() {
  const { id } = useParams();
  const confirm = useConfirm();
  const draftKey = `quizDraft:${id}:${localStorage.getItem("userName") || ""}`;

  const [quiz, setQuiz] = useState(null);
  const [layout, setLayout] = useState({ qOrder: [], oOrder: [] });
  const [answers, setAnswers] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);

  const answersRef = useRef([]);
  const submittedRef = useRef(false);
  const endAtRef = useRef(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/quizzes/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const data = res.data;
        setQuiz(data);

        if (data.result) {
          localStorage.removeItem(draftKey);
          setOutcome({ result: data.result, review: data.review });
        } else {
          const qs = data.questions;

          // restore an earlier, unfinished attempt on this device
          let saved = null;
          try {
            saved = JSON.parse(localStorage.getItem(draftKey));
          } catch (e) {
            saved = null;
          }
          const restore = saved && Array.isArray(saved.answers) && saved.answers.length === qs.length;

          setLayout(
            restore && layoutOk(saved.layout, qs)
              ? saved.layout
              : {
                  qOrder: data.shuffle ? shuffled(qs.length) : qs.map((_, i) => i),
                  oOrder: qs.map((q) => (data.shuffle ? shuffled(q.options.length) : q.options.map((_, i) => i))),
                }
          );
          setAnswers(restore ? saved.answers : Array(qs.length).fill(null));
          if (restore && saved.answers.some((a) => a !== null)) {
            toast.info("We restored the answers you'd already picked.");
          }

          if (data.timeLimitMinutes > 0 && data.timeLeftSeconds != null) {
            endAtRef.current = Date.now() + data.timeLeftSeconds * 1000;
            setSecondsLeft(data.timeLeftSeconds);
          }
        }
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this quiz");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, draftKey]);

  // keep a copy of the answers on this device
  useEffect(() => {
    if (!quiz || outcome || answers.length === 0) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ answers, layout }));
    } catch (e) {
      // storage full or blocked: ignore
    }
  }, [answers, layout, quiz, outcome, draftKey]);

  const doSubmit = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setMapOpen(false);
      try {
        const res = await axios.post(
          `${API_URL}/api/quizzes/${id}/submit`,
          { answers: answersRef.current.map((a) => (a === null ? -1 : a)) },
          { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
        );
        localStorage.removeItem(draftKey);
        setOutcome({ result: res.data.result, review: res.data.review });
        if (auto) toast.info("Time's up! Your answers were submitted.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        submittedRef.current = false;
        toast.error(err.response?.data?.message || "Submission failed");
      } finally {
        setSubmitting(false);
      }
    },
    [id, draftKey]
  );

  // countdown (based on the clock, so it stays correct even if the tab is in the background)
  useEffect(() => {
    if (!quiz || outcome || endAtRef.current == null) return undefined;
    const tick = () => {
      const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) doSubmit(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [quiz, outcome, doSubmit]);

  // tell the rest of the app a quiz is in progress, and use the browser's own warning where it works
  useEffect(() => {
    if (!quiz || outcome) return undefined;
    window.__quizInProgress = true;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => {
      window.__quizInProgress = false;
      window.removeEventListener("beforeunload", handler);
    };
  }, [quiz, outcome]);

  const handleManualSubmit = async () => {
    const unanswered = answers.filter((a) => a === null).length;
    const ok = await confirm({
      title: "Submit your quiz?",
      message: unanswered
        ? `You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. You can't retake this quiz.`
        : "You can't retake this quiz.",
      confirmLabel: "Submit",
    });
    if (ok) doSubmit(false);
  };

  const jumpTo = (pos) => {
    setMapOpen(false);
    setTimeout(
      () => document.getElementById(`q-${pos}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
      60
    );
  };

  const jumpToUnanswered = () => {
    const pos = layout.qOrder.findIndex((qi) => answers[qi] === null);
    if (pos >= 0) jumpTo(pos);
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-1/3 rounded bg-slate-200" />
        <div className="h-40 rounded-2xl bg-slate-200" />
        <div className="h-40 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <>
        {back}
        <div className="card p-10 text-center text-slate-500 mt-2">{error}</div>
      </>
    );
  }

  // ---------- Results ----------
  if (outcome) {
    const { result, review } = outcome;
    const pct = Math.round((result.score / result.total) * 100);
    const message = result.timedOut
      ? "The time ran out before this was submitted."
      : pct >= 75
      ? "Great work!"
      : pct >= 50
      ? "Good effort. Review the ones you missed."
      : "Keep practicing. Check the answers below.";

    return (
      <>
        {back}
        <div className="card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 mt-2">
          <Ring pct={pct} />
          <div className="text-center sm:text-left">
            <p className="text-sm text-slate-500">{quiz.course?.title}</p>
            <h2 className="text-2xl font-bold text-slate-800">{quiz.title}</h2>
            <p className="mt-2 text-slate-600">
              You got <span className="font-semibold">{result.score}</span> out of{" "}
              <span className="font-semibold">{result.total}</span> correct. {message}
            </p>
          </div>
        </div>

        <h3 className="mt-6 mb-3 font-semibold text-slate-800">Review</h3>
        <div className="space-y-4">
          {review.map((q, qi) => {
            const unanswered = q.selected === null;
            return (
              <div key={qi} className="card p-4 sm:p-5">
                <p className="font-medium text-slate-800">
                  <span className="text-slate-400 mr-2">{qi + 1}.</span>
                  <MathText text={q.questionText} />
                </p>
                <QuestionImage url={q.imageUrl} />
                <ul className="mt-3 space-y-2">
                  {q.options.map((opt, oi) => {
                    const isCorrect = oi === q.correctAnswer;
                    const isSelected = oi === q.selected;
                    const tone = isCorrect
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : isSelected
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : "border-slate-200 text-slate-600";
                    return (
                      <li key={oi} className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-base sm:text-sm ${tone}`}>
                        <MathText text={opt} />
                        {isCorrect ? <FiCheckCircle size={18} className="shrink-0" /> : isSelected ? <FiXCircle size={18} className="shrink-0" /> : null}
                      </li>
                    );
                  })}
                </ul>
                {unanswered && <p className="mt-2 text-xs text-slate-400">You didn't answer this one.</p>}
                {q.explanation && (
                  <div className="mt-3 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
                    <span className="font-semibold">Explanation: </span>
                    <MathText text={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  // ---------- Taking the quiz ----------
  const total = quiz.questions.length;
  const answered = answers.filter((a) => a !== null).length;
  const unansweredCount = total - answered;
  const lowTime = secondsLeft !== null && secondsLeft <= 60;

  return (
    <>
      {back}
      <div className="mb-3">
        <p className="text-sm text-slate-500">{quiz.course?.title}</p>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">{quiz.title}</h2>
      </div>

      <div className="sticky top-16 z-20 -mx-4 px-4 sm:-mx-1 sm:px-1 py-2 bg-slate-50/95 backdrop-blur">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
          <span>{answered} of {total} answered</span>
          {secondsLeft !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${
                lowTime ? "bg-rose-100 text-rose-700 animate-pulse" : "bg-sky-50 text-sky-700"
              }`}
            >
              <FiClock size={14} /> {formatTime(secondsLeft)}
            </span>
          )}
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      <div className="space-y-4 mt-3">
        {layout.qOrder.map((qi, pos) => {
          const q = quiz.questions[qi];
          return (
            <div key={qi} id={`q-${pos}`} className="card p-4 sm:p-5 scroll-mt-44">
              <p className="font-medium text-slate-800 text-base">
                <span className="text-slate-400 mr-2">{pos + 1}.</span>
                <MathText text={q.questionText} />
              </p>
              <QuestionImage url={q.imageUrl} />
              <div className="mt-3 space-y-2.5">
                {layout.oOrder[qi].map((oi, opos) => (
                  <button
                    type="button"
                    key={oi}
                    onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                    className={`w-full min-h-[52px] flex items-start gap-3 text-left rounded-xl border px-4 py-3 text-base sm:text-sm transition-colors ${
                      answers[qi] === oi
                        ? "border-indigo-600 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600"
                        : "border-slate-200 text-slate-700 active:bg-slate-100 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className="font-semibold text-slate-400 shrink-0">{String.fromCharCode(65 + opos)}.</span>
                    <MathText text={q.options[oi]} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="h-20" />

      {/* Fixed bottom bar */}
      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl flex gap-2">
          <button onClick={() => setMapOpen(true)} className="btn-secondary flex-1">
            <FiGrid size={16} /> Questions · {answered}/{total}
          </button>
          <button onClick={handleManualSubmit} disabled={submitting} className="btn-primary flex-1">
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>

      {/* Question map */}
      {mapOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40" onClick={() => setMapOpen(false)}>
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-800">Questions</h3>
              <button onClick={() => setMapOpen(false)} className="grid place-items-center w-10 h-10 -mr-2 text-slate-500" aria-label="Close">
                <FiX size={20} />
              </button>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
              {layout.qOrder.map((qi, pos) => (
                <button
                  key={qi}
                  onClick={() => jumpTo(pos)}
                  className={`h-12 rounded-xl text-sm font-semibold ${
                    answers[qi] !== null ? "bg-indigo-600 text-white" : "border border-slate-300 text-slate-600"
                  }`}
                >
                  {pos + 1}
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-indigo-600" /> Answered</span>
              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded border border-slate-300" /> Not answered</span>
            </div>

            {unansweredCount > 0 && (
              <button onClick={jumpToUnanswered} className="btn-secondary w-full mt-4">
                Go to first unanswered ({unansweredCount} left)
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default TakeQuiz;