import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiArrowLeft, FiCheckCircle, FiXCircle } from "react-icons/fi";
import { API_URL } from "../apiConfig";

const scoreColor = (pct) => (pct >= 75 ? "#10b981" : pct >= 50 ? "#f59e0b" : "#f43f5e");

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

const back = (
  <Link to="/quizzes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4">
    <FiArrowLeft size={16} /> All quizzes
  </Link>
);

function TakeQuiz() {
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/quizzes/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setQuiz(res.data);
        if (res.data.result) setOutcome({ result: res.data.result, review: res.data.review });
        else setAnswers(Array(res.data.questions.length).fill(null));
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this quiz");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async () => {
    if (!window.confirm("Submit your answers? You can't retake this quiz.")) return;
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${API_URL}/api/quizzes/${id}/submit`,
        { answers },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );
      setOutcome({ result: res.data.result, review: res.data.review });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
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
        <div className="card p-10 text-center text-slate-500">{error}</div>
      </>
    );
  }

  // ---------- Results ----------
  if (outcome) {
    const { result, review } = outcome;
    const pct = Math.round((result.score / result.total) * 100);
    const message =
      pct >= 75 ? "Great work!" : pct >= 50 ? "Good effort. Review the ones you missed." : "Keep practicing. Check the answers below.";

    return (
      <>
        {back}
        <div className="card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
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
          {review.map((q, qi) => (
            <div key={qi} className="card p-5">
              <p className="font-medium text-slate-800">
                <span className="text-slate-400 mr-2">{qi + 1}.</span>
                {q.questionText}
              </p>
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
                    <li key={oi} className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${tone}`}>
                      <span>{opt}</span>
                      {isCorrect ? <FiCheckCircle size={16} /> : isSelected ? <FiXCircle size={16} /> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </>
    );
  }

  // ---------- Taking the quiz ----------
  const answered = answers.filter((a) => a !== null).length;
  const total = quiz.questions.length;

  return (
    <>
      {back}
      <div className="mb-4">
        <p className="text-sm text-slate-500">{quiz.course?.title}</p>
        <h2 className="text-2xl font-bold text-slate-800">{quiz.title}</h2>
      </div>

      <div className="sticky top-16 z-10 -mx-1 px-1 py-2 bg-slate-50/90 backdrop-blur">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
          <span>{answered} of {total} answered</span>
          <span>{Math.round((answered / total) * 100)}%</span>
        </div>
        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${(answered / total) * 100}%` }} />
        </div>
      </div>

      <div className="space-y-4 mt-3">
        {quiz.questions.map((q, qi) => (
          <div key={qi} className="card p-5">
            <p className="font-medium text-slate-800">
              <span className="text-slate-400 mr-2">{qi + 1}.</span>
              {q.questionText}
            </p>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, oi) => (
                <button
                  type="button"
                  key={oi}
                  onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                  className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors ${
                    answers[qi] === oi
                      ? "border-indigo-600 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600"
                      : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={handleSubmit} disabled={submitting || answered < total} className="btn-primary">
          {submitting ? "Submitting..." : "Submit quiz"}
        </button>
        {answered < total && (
          <p className="text-sm text-slate-500">Answer all {total} questions to submit.</p>
        )}
      </div>
    </>
  );
}

export default TakeQuiz;