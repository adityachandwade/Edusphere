export const CLASS_GROUPS = [
  { label: "Class 10", options: ["Class 10"] },
  { label: "Class 11", options: ["Class 11 PCB", "Class 11 PCM", "Class 11 PCMB"] },
  { label: "Class 12", options: ["Class 12 PCB", "Class 12 PCM", "Class 12 PCMB"] },
];
export const CLASS_OPTIONS = CLASS_GROUPS.flatMap((g) => g.options);
export const USERNAME_RE = /^[a-z0-9][a-z0-9._]{2,19}$/;