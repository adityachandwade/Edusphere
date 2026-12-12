import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiBookOpen, FiUsers } from "react-icons/fi";
import AuthLayout from "../layouts/AuthLayout";
import { API_URL } from "../apiConfig";

const ROLES = [
  { value: "student", label: "Student", desc: "Join courses and submit work", icon: FiBookOpen },
  { value: "instructor", label: "Instructor", desc: "Create courses and grade work", icon: FiUsers },
];

function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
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
      toast.error(
        err.response?.data?.error || err.response?.data?.message || "Registration failed!"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join EduSphere in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
          <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" className="input" required />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" className="input" autoComplete="email" required />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" className="input" minLength={6} autoComplete="new-password" required />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">I am a</label>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = form.role === r.value;
              return (
                <button
                  type="button"
                  key={r.value}
                  onClick={() => setForm({ ...form, role: r.value })}
                  className={`text-left p-3 rounded-xl border transition-colors ${
                    active
                      ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                      : "border-slate-300 bg-white hover:border-slate-400"
                  }`}
                >
                  <Icon size={18} className={active ? "text-indigo-600" : "text-slate-400"} />
                  <p className="text-sm font-semibold text-slate-800 mt-1">{r.label}</p>
                  <p className="text-xs text-slate-500">{r.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Register;