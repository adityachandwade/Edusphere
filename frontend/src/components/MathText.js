import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { assetUrl } from "../apiConfig";

// $$...$$   \[...\]   \(...\)   $...$  (a lone $ before a number, like "$5", is left alone)
const MATH_RE = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^$\n]*[^$\s]\$(?!\d))/g;

const renderMath = (token) => {
  let tex;
  let display = false;
  if (token.startsWith("$$") || token.startsWith("\\[")) {
    tex = token.slice(2, -2);
    display = true;
  } else if (token.startsWith("\\(")) {
    tex = token.slice(2, -2);
  } else {
    tex = token.slice(1, -1);
  }
  try {
    return katex.renderToString(tex.trim(), {
      displayMode: display,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch (e) {
    return null;
  }
};

export default function MathText({ text, className = "" }) {
  const parts = useMemo(() => String(text ?? "").split(MATH_RE), [text]);

  return (
    <span className={`whitespace-pre-wrap ${className}`}>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part ? <React.Fragment key={i}>{part}</React.Fragment> : null;
        const html = renderMath(part);
        return html ? (
          <span key={i} dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        );
      })}
    </span>
  );
}

export function QuestionImage({ url }) {
  if (!url) return null;
  return (
    <a href={assetUrl(url)} target="_blank" rel="noopener noreferrer" className="inline-block mt-3">
      <img
        src={assetUrl(url)}
        alt="Diagram for this question"
        className="max-h-72 rounded-xl border border-slate-200 bg-white object-contain"
      />
    </a>
  );
}