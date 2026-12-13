import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiHelpCircle } from "react-icons/fi";
import { PageHeader, EmptyState } from "../components/ui";
import { API_URL } from "../apiConfig";

const chip = (pct) =>
  pct >= 75 ? "bg-emerald-50 text-emerald-700" : pct >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";

function Quizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/quizzes/my`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setQuizzes(res.data);
      } catch (err) {
        toast.error("Failed to load quizzes");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <>
      <PageHeader title="Quizzes" subtitle="Test yourself on the courses you've joined. Each quiz can be taken once." />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-5 animate-pulse h-40" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={FiHelpCircle}
          title="No quizzes yet"
          text="Quizzes from your enrolled courses will show up here."
          action={<Link to="/courses" className="btn-primary">Browse courses</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes.map((q) => {
            const pct = q.result ? Math.round((q.result.score / q.result.total) * 100) : null;
            return (
              <div key={q._id} className="card p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <span className="badge bg-indigo-50 text-indigo-700 truncate max-w-[60%]">{q.course?.title}</span>
                  {q.result ? (
                    <span className={`badge ${chip(pct)}`}>{pct}%</span>
                  ) : (
                    <span className="badge bg-amber-50 text-amber-700">Not taken</span>
                  )}
                </div>
                <h3 className="mt-3 text-lg font-semibold text-slate-800">{q.title}</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {q.questionCount} question{q.questionCount === 1 ? "" : "s"}
                  {q.result && ` · scored ${q.result.score}/${q.result.total}`}
                  {q.timeLimitMinutes > 0 && ` · ${q.timeLimitMinutes} min`}
                </p>
                <div className="mt-auto pt-4">
                  <Link to={`/quizzes/${q._id}`} className={`${q.result ? "btn-secondary" : "btn-primary"} w-full`}>
                    {q.result ? "View results" : "Start quiz"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

export default Quizzes;