import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../layouts/AuthLayout";
import { useSettings } from "../context/SettingsContext";
import { CLASS_OPTIONS, USERNAME_RE } from "../utils/accounts";
import { API_URL } from "../apiConfig";

const HINT_TONE = {
  ok: "text-emerald-600",
  taken: "text-rose-600",
  invalid: "text-rose-600",
  checking: "text-slate-400",
  idle: "text-slate-400",
};

function Register() {
  const { settings } = useSettings();
  const [form, setForm] = useState({ name: "", username: "", studentClass: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [avail, setAvail] = useState({ state: "idle", message: "" });
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // live "is this username free?" check
  useEffect(() => {
    const u = form.username.trim().toLowerCase();
    if (!u) {
      setAvail({ state: "idle", message: "" });
      return undefined;
    }
    if (!USERNAME_RE.test(u)) {
      setAvail({ state: "invalid", message: "Use 3 to 20 letters, numbers, dots or underscores" });
      return undefined;
    }
    setAvail({ state: "checking", message: "Checking..." });
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${API_URL}/api/users/username-available`, { params: { u } });
        if (!cancelled) {
          setAvail({ state: res.data.available ? "ok" : "taken", message: res.data.message });
        }
      } catch (err) {
        if (!cancelled) setAvail({ state: "idle", message: "" });
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [form.username]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/users/register`, {
        ...form,
        username: form.username.trim().toLowerCase(),
      });
      toast.success("Account created! Log in with your username.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const blocked = avail.state === "taken" || avail.state === "invalid" || avail.state === "checking";

  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Join in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {!settings.allowRegistration ? (
        <div className="rounded-xl bg-slate-100 px-4 py-6 text-center text-slate-600">
          Registration is currently closed. Please contact the centre to get an account.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
            <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" className="input" required />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Choose a username</label>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="e.g. rahul.sharma12"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
            />
            <p className={`text-xs mt-1 min-h-[1rem] ${HINT_TONE[avail.state]}`}>
              {avail.message || "You'll use this to log in. Don't use your phone number."}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Your class</label>
            <select name="studentClass" value={form.studentClass} onChange={handleChange} className="input" required>
              <option value="" disabled>Choose your class</option>
              {CLASS_OPTIONS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="At least 6 characters"
              className="input"
              minLength={6}
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" disabled={loading || blocked} className="btn-primary w-full py-2.5">
            {loading ? "Creating account..." : "Create account"}
          </button>
          <p className="text-xs text-slate-400 text-center">
            Teacher accounts are created by the centre's admin.
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default Register;