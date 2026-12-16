import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import AuthLayout from "../layouts/AuthLayout";
import { API_URL } from "../apiConfig";

function AdminRecovery() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", code: "", newPassword: "", confirm: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) return toast.error("The new passwords don't match");
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/api/users/recover-admin-password`, {
        email: form.email,
        code: form.code,
        newPassword: form.newPassword,
      });
      toast.success(res.data.message || "Password updated");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.error || "Could not reset the password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset admin password"
      subtitle="Use one of the recovery codes you saved."
      footer={
        <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
          Back to log in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Admin email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} className="input" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Recovery code</label>
          <input
            name="code"
            value={form.code}
            onChange={handleChange}
            placeholder="XXXXX-XXXXX"
            className="input font-mono tracking-wider uppercase"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">New password</label>
          <input name="newPassword" type="password" value={form.newPassword} onChange={handleChange} className="input" minLength={6} autoComplete="new-password" required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Confirm new password</label>
          <input name="confirm" type="password" value={form.confirm} onChange={handleChange} className="input" autoComplete="new-password" required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
          {loading ? "Resetting..." : "Reset password"}
        </button>
        <p className="text-xs text-slate-400 text-center">
          Lost your codes too? Ask the super admin to reset your password.
        </p>
      </form>
    </AuthLayout>
  );
}

export default AdminRecovery;