import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
  FiArrowLeft, FiPlus, FiX, FiTrash2, FiHelpCircle, FiUsers, FiClipboard, FiImage, FiClock, FiShuffle,
} from "react-icons/fi";
import { PageHeader, Avatar, EmptyState, userHandle } from "../components/ui";
import MathText, { QuestionImage } from "../components/MathText";
import { parseQuizText } from "../utils/quizParser";
import { API_URL } from "../apiConfig";
import { useConfirm } from "../context/ConfirmContext";

const MAX_QUESTIONS = 100;

const newQuestion = () => ({
  questionText: "",
  options: ["", ""],
  correctAnswer: null,
  imageUrl: "",
  explanation: "",
});

const isBlank = (q) =>
  !q.questionText.trim() && q.options.every((o) => !o.trim()) && !q.imageUrl && !q.explanation.trim();

const hasMath = (s) => /\$|\\\(|\\\[/.test(s);

const chip = (pct) =>
  pct >= 75 ? "bg-emerald-50 text-emerald-700" : pct >= 50 ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700";

const SAMPLE = `1. What is the value of $\\frac{1}{2} + \\frac{1}{4}$?
A) 1/4
B) 3/4
C) 1
D) 2/3
Answer: B
Explanation: The common denominator is 4, so 2/4 + 1/4 = 3/4.

2. Which planet is known as the Red Planet?
A) Venus
B) Mars
C) Jupiter
D) Saturn
Answer: B`;

function QuizBuilder({ saving, onSubmit, onCancel }) {
  const [title, setTitle] = useState("");
  const [timeLimit, setTimeLimit] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [questions, setQuestions] = useState([newQuestion()]);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [uploadingIdx, setUploadingIdx] = useState(null);

  const parsed = useMemo(() => (pasteText.trim() ? parseQuizText(pasteText) : null), [pasteText]);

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
        if (correct != null) {
          if (oi === correct) correct = null;
          else if (oi < correct) correct -= 1;
        }
        return { ...q, options: q.options.filter((_, j) => j !== oi), correctAnswer: correct };
      })
    );

  const removeQuestion = (qi) => setQuestions((qs) => (qs.length > 1 ? qs.filter((_, i) => i !== qi) : qs));

  const importParsed = () => {
    if (!parsed || parsed.questions.length === 0) return;
    const incoming = parsed.questions.map(({ notes, ...q }) => q);
    setQuestions((qs) => {
      const base = qs.length === 1 && isBlank(qs[0]) ? [] : qs;
      return [...base, ...incoming].slice(0, MAX_QUESTIONS);
    });
    toast.success(
      `${incoming.length} question${incoming.length === 1 ? "" : "s"} added. Check the ones marked in red.`
    );
    setPasteText("");
    setShowPaste(false);
  };

  const uploadImage = async (qi, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("image", file);
    setUploadingIdx(qi);
    try {
      const res = await axios.post(`${API_URL}/api/uploads/quiz-image`, fd, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      updateQuestion(qi, { imageUrl: res.data.url });
    } catch (err) {
      toast.error(err.response?.data?.message || "Image upload failed");
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("Give the quiz a title");
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) return toast.error(`Question ${i + 1} is empty`);
      if (q.options.some((o) => !o.trim())) return toast.error(`Fill in every option for question ${i + 1}`);
      if (q.correctAnswer == null) return toast.error(`Select the correct answer for question ${i + 1}`);
    }
    onSubmit({
      title: title.trim(),
      timeLimitMinutes: Number(timeLimit) || 0,
      shuffle,
      questions: questions.map((q) => ({
        questionText: q.questionText.trim(),
        options: q.options.map((o) => o.trim()),
        correctAnswer: q.correctAnswer,
        imageUrl: q.imageUrl,
        explanation: q.explanation.trim(),
      })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="card p-5 sm:p-6 mb-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-800">New quiz</h3>
        <button type="button" onClick={onCancel} className="text-slate-400 hover:text-slate-600" aria-label="Close">
          <FiX size={20} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-3">
          <label className="block text-sm font-medium text-slate-700 mb-1">Quiz title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Chapter 3 test" className="input" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Time limit (minutes)</label>
          <input
            type="number"
            min="0"
            max="300"
            value={timeLimit}
            onChange={(e) => setTimeLimit(e.target.value)}
            className="input"
          />
          <p className="text-xs text-slate-400 mt-1">0 means no time limit</p>
        </div>
        <label className="md:col-span-2 flex items-start gap-3 rounded-xl border border-slate-200 p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={shuffle}
            onChange={(e) => setShuffle(e.target.checked)}
            className="mt-1 accent-indigo-600 w-4 h-4"
          />
          <span>
            <span className="block text-sm font-medium text-slate-700">Shuffle questions and options</span>
            <span className="block text-xs text-slate-500">Each student sees a different order.</span>
          </span>
        </label>
      </div>

      {/* Paste import */}
      <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-800">Have the questions already?</p>
            <p className="text-xs text-slate-500">Paste them from Word, a PDF, a website or ChatGPT instead of typing each one.</p>
          </div>
          <button type="button" onClick={() => setShowPaste((v) => !v)} className="btn-secondary">
            <FiClipboard size={16} /> {showPaste ? "Hide" : "Paste questions"}
          </button>
        </div>

        {showPaste && (
          <div className="mt-4 space-y-3">
            <textarea
              rows="10"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste your questions here..."
              className="input font-mono text-xs"
            />
            <details className="text-xs text-slate-600">
              <summary className="cursor-pointer font-medium text-indigo-700">See the format that works best</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-white border border-slate-200 p-3">{SAMPLE}</pre>
              <p className="mt-2">
                Number each question, label options A, B, C…, and add an "Answer: B" line. Formulas go between dollar
                signs, like $x^2$. Images can't be pasted: add them with the picture button on each question afterwards.
              </p>
            </details>

            {parsed && (
              <div className="rounded-xl bg-white border border-slate-200 p-3 text-sm">
                {parsed.questions.length === 0 ? (
                  <p className="text-rose-600">
                    I couldn't find any questions. Number them like "1." and label options "A)".
                  </p>
                ) : (
                  <>
                    <p className="font-medium text-slate-800">
                      Found {parsed.questions.length} question{parsed.questions.length === 1 ? "" : "s"}
                    </p>
                    {parsed.warnings.length > 0 && (
                      <ul className="mt-2 list-disc pl-5 text-amber-700 space-y-0.5">
                        {parsed.warnings.slice(0, 8).map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                        {parsed.warnings.length > 8 && <li>...and {parsed.warnings.length - 8} more</li>}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={importParsed}
              disabled={!parsed || parsed.questions.length === 0}
              className="btn-primary"
            >
              Add to quiz
            </button>
          </div>
        )}
      </div>

      {/* Questions */}
      {questions.map((q, qi) => {
        const needsAnswer = q.correctAnswer == null && (q.questionText.trim() || q.options.some((o) => o.trim()));
        return (
          <div
            key={qi}
            className={`rounded-xl border p-4 space-y-3 ${needsAnswer ? "border-rose-300 bg-rose-50/30" : "border-slate-200"}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Question {qi + 1}</p>
              {questions.length > 1 && (
                <button type="button" onClick={() => removeQuestion(qi)} className="text-slate-400 hover:text-red-600" aria-label="Remove question">
                  <FiTrash2 size={16} />
                </button>
              )}
            </div>

            <textarea
              rows="2"
              value={q.questionText}
              onChange={(e) => updateQuestion(qi, { questionText: e.target.value })}
              placeholder="Type the question (formulas go between $ signs, like $x^2 + 1$)"
              className="input"
            />
            {hasMath(q.questionText) && (
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <span className="text-xs uppercase tracking-wide text-slate-400 mr-2">Preview</span>
                <MathText text={q.questionText} />
              </div>
            )}

            {/* image */}
            <div>
              {q.imageUrl ? (
                <div className="flex items-start gap-3">
                  <QuestionImage url={q.imageUrl} />
                  <button
                    type="button"
                    onClick={() => updateQuestion(qi, { imageUrl: "" })}
                    className="mt-3 text-xs text-slate-500 hover:text-red-600"
                  >
                    Remove image
                  </button>
                </div>
              ) : (
                <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-indigo-600 hover:underline">
                  <FiImage size={16} />
                  {uploadingIdx === qi ? "Uploading..." : "Add image or diagram"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    disabled={uploadingIdx !== null}
                    onChange={(e) => {
                      uploadImage(qi, e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>

            <div className="space-y-2">
              {q.options.map((opt, oi) => (
                <div key={oi}>
                  <div className="flex items-center gap-2">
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
                      placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                      className="input"
                    />
                    {q.options.length > 2 && (
                      <button type="button" onClick={() => removeOption(qi, oi)} className="text-slate-400 hover:text-red-600 shrink-0" aria-label="Remove option">
                        <FiX size={16} />
                      </button>
                    )}
                  </div>
                  {hasMath(opt) && (
                    <p className="ml-6 mt-1 text-sm text-slate-600">
                      <MathText text={opt} />
                    </p>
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
              <p className={`text-xs ${needsAnswer ? "text-rose-600 font-medium" : "text-slate-400"}`}>
                {needsAnswer ? "Select the circle next to the correct answer" : "The selected circle is the correct answer"}
              </p>
            </div>

            <input
              value={q.explanation}
              onChange={(e) => updateQuestion(qi, { explanation: e.target.value })}
              placeholder="Explanation shown to students after the quiz (optional)"
              className="input"
            />
          </div>
        );
      })}

      <div className="flex flex-wrap gap-3">
        {questions.length < MAX_QUESTIONS && (
          <button type="button" onClick={() => setQuestions((qs) => [...qs, newQuestion()])} className="btn-secondary">
            <FiPlus size={16} /> Add question
          </button>
        )}
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving..." : `Create quiz (${questions.length} question${questions.length === 1 ? "" : "s"})`}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}

function InstructorQuizzes() {
  const { courseId } = useParams();
  const confirm = useConfirm();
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
    if (!(await confirm({ title: "Delete this quiz?", message: "All student results for it will be deleted too.", confirmLabel: "Delete", danger: true }))) return;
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
          text="Create a multiple-choice quiz, or paste a whole set of questions. Students are graded instantly."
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
                  <div className="flex flex-wrap gap-2 mt-2">
                    {q.timeLimitMinutes > 0 && (
                      <span className="badge bg-sky-50 text-sky-700 gap-1">
                        <FiClock size={12} /> {q.timeLimitMinutes} min
                      </span>
                    )}
                    {q.shuffle && (
                      <span className="badge bg-violet-50 text-violet-700 gap-1">
                        <FiShuffle size={12} /> Shuffled
                      </span>
                    )}
                  </div>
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
                                <p className="text-xs text-slate-500 truncate">{userHandle(r.studentId)}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {r.timedOut && <span className="badge bg-amber-50 text-amber-700">Timed out</span>}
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