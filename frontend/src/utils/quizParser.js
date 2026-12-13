// Turns pasted text into quiz questions.
// Handles:  1. / Q1) / Question 1:   A) / (a) / a.   Answer: B   Explanation: ...
// also options on one line ("A) 4  B) 5  C) 6  D) 7"), and options marked with * or ✓.

const Q_START = /^\s*(?:q(?:uestion)?\.?\s*)?(\d{1,3})\s*(?:[.):]\s*|-\s+)(\S.*)$/i;
const OPTION = /^\s*\(?([A-Fa-f])[.):\]]\s+(\S.*)$/;
const ANSWER_LETTER = /^\s*(?:correct\s+answer|correct|answer|ans|key)\s*(?:is\s+|[:\-=.]\s*)\(?([A-Fa-f])\)?(?:[.)\s]|$)/i;
const ANSWER_TEXT = /^\s*(?:correct\s+answer|correct|answer|ans|key)\s*[:\-=]\s*(\S.*)$/i;
const EXPLANATION = /^\s*(?:explanation|solution|sol|reason)\s*[:\-]\s*(.*)$/i;
const CORRECT_MARK = /\s*(?:\*|✓|✔|\(correct\))\s*$/i;

const letterIndex = (l) => l.toUpperCase().charCodeAt(0) - 65;

// "A) 4  B) 5  C) 6  D) 7"  ->  ["4", "5", "6", "7"]
function splitInlineOptions(line) {
  if (!/^\s*\(?[Aa][.)]\s/.test(line)) return null;
  const re = /(?:^|\s)\(?([A-Fa-f])[.)]\s+/g;
  const marks = [];
  let m;
  while ((m = re.exec(line)) !== null) {
    marks.push({ letter: m[1].toUpperCase(), start: m.index, end: re.lastIndex });
  }
  if (marks.length < 2 || marks[1].letter !== "B") return null;
  return marks.map((mk, i) =>
    line.slice(mk.end, i + 1 < marks.length ? marks[i + 1].start : line.length).trim()
  );
}

export function parseQuizText(raw) {
  const lines = String(raw || "").replace(/\r/g, "").split("\n");
  const questions = [];
  const warnings = [];
  let cur = null;
  let mode = "idle"; // question | option | explanation | done

  const finish = () => {
    if (!cur) return;
    const notes = [];

    let options = cur.options.map((o) => ({
      text: o.replace(CORRECT_MARK, "").trim(),
      marked: CORRECT_MARK.test(o),
    }));
    if (options.length > 6) {
      notes.push("has more than 6 options, extras were dropped");
      options = options.slice(0, 6);
    }
    while (options.length < 2) options.push({ text: "", marked: false });
    if (cur.options.length < 2) notes.push("needs at least 2 options");

    let correct = cur.correct;
    if (correct == null) {
      const marked = options.findIndex((o) => o.marked);
      if (marked >= 0) correct = marked;
    }
    if (correct == null && cur.answerText) {
      const target = cur.answerText.trim().toLowerCase();
      const hit = options.findIndex((o) => o.text.toLowerCase() === target);
      if (hit >= 0) correct = hit;
    }
    if (correct != null && correct >= options.length) {
      notes.push("the answer letter doesn't match any option");
      correct = null;
    }
    if (correct == null) notes.push("no correct answer found. Pick it below");

    notes.forEach((n) => warnings.push(`Question ${cur.number}: ${n}`));
    questions.push({
      questionText: cur.questionText.trim(),
      options: options.map((o) => o.text),
      correctAnswer: correct,
      explanation: cur.explanation.trim(),
      imageUrl: "",
      notes,
    });
    cur = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // a new numbered question?
    const q = line.match(Q_START);
    if (q) {
      const n = Number(q[1]);
      // inside explanations, "1. 2. 3." are usually steps, so only accept the next question number
      const isNew = !cur || (mode !== "explanation" && mode !== "done") || n === cur.number + 1;
      if (isNew) {
        finish();
        cur = { number: n, questionText: q[2], options: [], correct: null, answerText: null, explanation: "" };
        mode = "question";
        continue;
      }
    }
    if (!cur) continue; // text before the first question (headings etc.)

    const ex = line.match(EXPLANATION);
    if (ex) {
      cur.explanation = ex[1];
      mode = "explanation";
      continue;
    }

    const al = line.match(ANSWER_LETTER);
    if (al) {
      cur.correct = letterIndex(al[1]);
      mode = "done";
      continue;
    }
    const at = line.match(ANSWER_TEXT);
    if (at) {
      cur.answerText = at[1];
      mode = "done";
      continue;
    }

    if (mode !== "explanation") {
      const inline = splitInlineOptions(line);
      if (inline) {
        inline.forEach((o) => cur.options.push(o));
        mode = "option";
        continue;
      }
      const opt = line.match(OPTION);
      if (opt) {
        cur.options.push(opt[2]);
        mode = "option";
        continue;
      }
    }

    // continuation lines
    if (mode === "question") cur.questionText += `\n${line}`;
    else if (mode === "option") cur.options[cur.options.length - 1] += ` ${line}`;
    else cur.explanation += `${cur.explanation ? "\n" : ""}${line}`;
  }
  finish();

  return { questions, warnings };
}