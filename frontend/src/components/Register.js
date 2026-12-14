import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../layouts/AuthLayout";
import { useSettings } from "../context/SettingsContext";
import { API_URL } from "../apiConfig";

function Register() {
  const { settings } = useSettings();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/api/users/register`, form);
      toast.success("Registration successful! Please log in.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.error || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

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
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" className="input" autoComplete="email" autoCapitalize="none" autoCorrect="off"required />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" className="input" minLength={6} autoComplete="new-password" required />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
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