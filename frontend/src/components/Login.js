import React, { useState, useContext } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import AuthLayout from "../layouts/AuthLayout";
import { API_URL } from "../apiConfig";

const HOME = {
  student: "/student-dashboard",
  instructor: "/instructor-dashboard",
  admin: "/admin-dashboard",
};

function Login() {
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/users/login`, form);
      const { token, user } = res.data;
      login(token, user.role, user.name);
      localStorage.setItem("isSuperAdmin", user.isSuperAdmin ? "1" : "0");
      if (user.mustChangePassword) localStorage.setItem("mustChangePassword", "1");
      else localStorage.removeItem("mustChangePassword");
      if (user.role === "admin") {
        localStorage.setItem("needsRecoveryCodes", user.recoveryCodesLeft > 0 ? "0" : "1");
      } else {
        localStorage.removeItem("needsRecoveryCodes");
      }
      toast.success("Login successful!");
      navigate(HOME[user.role] || "/dashboard");
    } catch (err) {
      toast.error(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Could not reach the server. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue to your dashboard."
      footer={
        <>
          New student?{" "}
          <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
          <input
            name="identifier"
            value={form.identifier}
            onChange={handleChange}
            placeholder="Your username"
            className="input"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
          />
          <p className="text-xs text-slate-400 mt-1">Admins: use your email address here.</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <div className="relative">
            <input
              name="password"
              type={showPw ? "text" : "password"}
              value={form.password}
              onChange={handleChange}
              placeholder="Your password"
              className="input pr-12"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute inset-y-0 right-1 grid place-items-center w-11 text-slate-400 hover:text-slate-600"
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-1">Forgot your username or password? Ask your centre's admin. They can look up your username and reset your password.</p>
          <Link to="/admin-recovery" className="text-xs font-semibold text-indigo-600 hover:underline">
            Admin? Reset your password with a recovery code
          </Link>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Login;