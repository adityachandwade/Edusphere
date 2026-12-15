import React from "react";
import { CLASS_GROUPS } from "../utils/accounts";

export default function ClassSelect({
  value,
  onChange,
  name = "studentClass",
  placeholder = "Choose your class",
  required = false,
  className = "input",
}) {
  return (
    <select name={name} value={value} onChange={onChange} required={required} className={className}>
      <option value="" disabled={required}>{placeholder}</option>
      {CLASS_GROUPS.map((g) =>
        g.options.length === 1 ? (
          <option key={g.label} value={g.options[0]}>{g.options[0]}</option>
        ) : (
          <optgroup key={g.label} label={g.label}>
            {g.options.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </optgroup>
        )
      )}
    </select>
  );
}