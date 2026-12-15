export const API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5001";

export const assetUrl = (p) => {
  if (!p) return null;
  if (/^https?:\/\//.test(p)) return p;
  return `${API_URL}/${String(p).replace(/\\/g, "/").replace(/^\/+/, "")}`;
};  // rebuild
