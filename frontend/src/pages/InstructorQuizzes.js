import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { FiArrowLeft, FiPlus, FiX, FiTrash2, FiHelpCircle, FiUsers } from "react-icons/fi";
import { PageHeader, Avatar, EmptyState } from "../components/ui";
import { API_URL } from "../apiConfig";

const newQuestion = () => ({ questionText: "", options: ["", ""], correctAnswer: 0 });

const chip = (pct) =>
  pct >= 75 ? "bg-emerald-50 text-emerald-700" : pct >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";

function QuizBuilder({ saving, onSubmit, onCancel }) {
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState([newQuestion()]);

  const updateQuestion = (qi, patch) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));

  const updateOption = (qi, oi, value) =>
    setQuestions((qs) =>
      qs.map((q, i) => (i === qi ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q))
    );

  const addOption = (qi) =>
    setQuestions((qs) =>
      qs.map((q, i) => (i === qi && q.options.length < 6 ? { ...q, options: [...q.options, ""] } : q))
    );

  const removeOption = (qi, oi) =>
    setQuestions((qs) =>
      qs.map((q, i) => {
        if (i !== qi || q.options.length <= 2) return q;
        let correct = q.correctAnswer;
        if (oi === correct) correct = 0;
        else if (oi < correct) correct -= 1;
        return { ...q, options: q.options.filter((_, j) => j !== oi), correctAnswer: correct };
      })
    );

  const removeQuestion = (qi) => setQuestions((qs) => (qs.length > 1 ? qs.filter((_, i) => i !== qi) : qs));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Give the quiz a title");
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].questionText.trim()) return toast.error(`Question ${i + 1} is empty`);
      if (questions[i].options.some((o) => !o.trim())) {
        return toast.error(`Fill in every option for question ${i + 1}`);
      }
    }
    onSubmit({
      title: title.trim(),
      questions: questions.map((q) => ({
        questionText: q.questionText.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: q.correctAnswer,
      })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="card p-5 sm:p-6 mb-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800">New quiz</h3>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600" aria-label="Close">
          <FiX size={20} />
        </button>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Quiz title</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Week 1 check-in" className="input" />
      </div>

      {questions.map((q, qi) => (
        <div key={qi} className="rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">Question {qi + 1}</p>
            {questions.length > 1 && (
              <button type="button" onClick={() => removeQuestion(qi)} className="text-slate-400 hover:text-red-600" aria-label="Remove question">
                <FiTrash2 size={16} />
              </button>
            )}
          </div>

          <input
            value={q.questionText}
            onChange={(e) => updateQuestion(qi, { questionText: e.target.value })}
            placeholder="Type the question"
            className="input"
          />

          <div className="space-y-2">
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${qi}`}
                  checked={q.correctAnswer === oi}
                  onChange={() => updateQuestion(qi, { correctAnswer: oi })}
                  className="accent-indigo-600 w-4 h-4 shrink-0"
                  title="Mark as the correct answer"
                />
                <input
                  value={opt}
                  onChange={(e) => updateOption(qi, oi, e.target.value)}
                  placeholder={`Option ${oi + 1}`}
                  className="input"
                />
                {q.options.length > 2 && (
                  <button type="button" onClick={() => removeOption(qi, oi)} className="text-slate-400 hover:text-red-600 shrink-0" aria-label="Remove option">
                    <FiX size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {q.options.length < 6 ? (
              <button type="button" onClick={() => addOption(qi)} className="text-sm font-medium text-indigo-600 hover:underline">
                + Add option
              </button>
            ) : (
              <span />
            )}
            <p className="text-xs text-slate-400">Select the circle next to the correct answer</p>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-3">
        {questions.length < 30 && (
          <button type="button" onClick={() => setQuestions((qs) => [...qs, newQuestion()])} className="btn-secondary">
            <FiPlus size={16} /> Add question
          </button>
        )}
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving..." : "Create quiz"}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}

function InstructorQuizzes() {
  const { courseId } = useParams();
  const token = localStorage.getItem("token");
  const authConfig = { headers: { Authorization: `Bearer ${token}` } };

  const [courseTitle, setCourseTitle] = useState("");
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [results, setResults] = useState({});

  useEffect(() => {
    axios
      .get(`${API_URL}/api/courses/${courseId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setCourseTitle((res.data.course || res.data).title || ""))
      .catch(() => {});
  }, [courseId, token]);

  const loadQuizzes = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/quizzes/course/${courseId}/manage`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setQuizzes(res.data);
    } catch (err) {
      toast.error("Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, [courseId, token]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      await axios.post(`${API_URL}/api/quizzes/course/${courseId}`, payload, authConfig);
      toast.success("Quiz created");
      setShowBuilder(false);
      loadQuizzes();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create quiz");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this quiz and all student results?")) return;
    try {
      await axios.delete(`${API_URL}/api/quizzes/${id}`, authConfig);
      toast.success("Quiz deleted");
      if (openId === id) setOpenId(null);
      loadQuizzes();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete quiz");
    }
  };

  const toggleResults = async (id) => {
    if (openId === id) return setOpenId(null);
    setOpenId(id);
    try {
      const res = await axios.get(`${API_URL}/api/quizzes/${id}/results`, authConfig);
      setResults((p) => ({ ...p, [id]: res.data.results }));
    } catch (err) {
      toast.error("Failed to load results");
    }
  };

  return (
    <>
      <Link to="/instructor/courses" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800 mb-4">
        <FiArrowLeft size={16} /> My courses
      </Link>

      <PageHeader
        title="Quizzes"
        subtitle={courseTitle || "Create auto-graded quizzes for this course."}
        action={
          !showBuilder && (
            <button onClick={() => setShowBuilder(true)} className="btn-primary">
              <FiPlus size={16} /> New quiz
            </button>
          )
        }
      />

      {showBuilder && <QuizBuilder saving={saving} onSubmit={handleCreate} onCancel={() => setShowBuilder(false)} />}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 w-1/3 bg-slate-200 rounded" />
              <div className="h-3 w-1/2 bg-slate-100 rounded mt-3" />
            </div>
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={FiHelpCircle}
          title="No quizzes yet"
          text="Create a multiple-choice quiz. Students are graded instantly."
          action={
            !showBuilder && (
              <button onClick={() => setShowBuilder(true)} className="btn-primary">
                <FiPlus size={16} /> New quiz
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {quizzes.map((q) => (
            <div key={q._id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">{q.title}</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {q.questionCount} question{q.questionCount === 1 ? "" : "s"} · {q.attempts} attempt
                    {q.attempts === 1 ? "" : "s"}
                    {q.average != null && ` · class average ${q.average}%`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleResults(q._id)} className="btn-primary !px-3 !py-1.5">
                    <FiUsers size={14} /> {openId === q._id ? "Hide" : "Results"}
                  </button>
                  <button
                    onClick={() => handleDelete(q._id)}
                    className="btn-secondary !px-3 !py-1.5 !text-red-600 hover:!bg-red-50"
                    aria-label="Delete quiz"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>
              </div>

              {openId === q._id && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {(results[q._id] || []).length === 0 ? (
                    <p className="text-sm text-slate-500">No one has taken this quiz yet.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {results[q._id].map((r) => {
                        const pct = Math.round((r.score / r.total) * 100);
                        return (
                          <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar name={r.studentId?.name || "?"} />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-800 truncate">{r.studentId?.name}</p>
                                <p className="text-xs text-slate-500 truncate">{r.studentId?.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs text-slate-400 hidden sm:inline">
                                {new Date(r.submittedAt).toLocaleDateString()}
                              </span>
                              <span className="text-sm font-semibold text-slate-700">
                                {r.score}/{r.total}
                              </span>
                              <span className={`badge ${chip(pct)}`}>{pct}%</span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default InstructorQuizzes;