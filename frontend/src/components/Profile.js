import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AuthContext } from "../context/AuthContext";
import { Avatar, RoleBadge, PageHeader } from "./ui";
import ClassSelect from "./ClassSelect";
import { CLASS_OPTIONS } from "../utils/accounts";
import { API_URL } from "../apiConfig";

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 py-3">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="text-sm font-medium text-slate-800 text-right break-all">{children}</span>
  </div>
);

function Profile() {
  const { setUserName } = useContext(AuthContext);
  const [me, setMe] = useState(null);
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        setMe(res.data);
        setName(res.data.name);
        setCls(CLASS_OPTIONS.includes(res.data.studentClass) ? res.data.studentClass : "");
      } catch (err) {
        toast.error("Failed to load your profile");
      }
    };
    load();
  }, []);

  const isStudent = me?.role === "student";
  const savedCls = CLASS_OPTIONS.includes(me?.studentClass) ? me.studentClass : "";
  const oldClass = isStudent && me.studentClass && !CLASS_OPTIONS.includes(me.studentClass);
  const changed = me && (name.trim() !== me.name || (isStudent && cls !== "" && cls !== savedCls));

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error("Please enter your name");
    setSaving(true);
    try {
      const payload = { name: name.trim() };
      if (isStudent && cls) payload.studentClass = cls;
      const res = await axios.put(`${API_URL}/api/users/update-profile`, payload, { headers: authHeaders() });
      setMe({ ...me, name: res.data.user.name, studentClass: res.data.user.studentClass });
      setUserName(res.data.user.name);
      localStorage.setItem("userName", res.data.user.name);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return toast.error("New password must be at least 6 characters");
    if (pw.newPassword !== pw.confirm) return toast.error("The new passwords don't match");

    setPwSaving(true);
    try {
      await axios.put(
        `${API_URL}/api/users/change-password`,
        { currentPassword: pw.currentPassword, newPassword: pw.newPassword },
        { headers: authHeaders() }
      );
      localStorage.removeItem("mustChangePassword");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setPwSaving(false);
    }
  };

  if (!me) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 w-40 rounded bg-slate-200" />
        <div className="h-72 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Your profile" subtitle="Your details and password." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={handleSave} className="card overflow-hidden">
          <div className="h-20 bg-indigo-600" />
          <div className="px-5 sm:px-6 pb-6">
            <Avatar name={me.name} className="w-20 h-20 text-3xl -mt-10 ring-4 ring-white" />
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-slate-800">{me.name}</h3>
              <RoleBadge role={me.role} superAdmin={me.isSuperAdmin} />
            </div>

            <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
              {me.username && <Row label="Username">@{me.username}</Row>}
              {me.email && <Row label="Email">{me.email}</Row>}
              {isStudent && me.studentClass && <Row label="Class">{me.studentClass}</Row>}
              <Row label="Member since">
                {new Date(me.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}
              </Row>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
              </div>

              {isStudent && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Class you're studying in</label>
                  <ClassSelect value={cls} onChange={(e) => setCls(e.target.value)} placeholder="Choose your class" />
                  {oldClass && (
                    <p className="text-xs text-amber-600 mt-1">
                      Your saved class ({me.studentClass}) is from an older list. Please choose your current class.
                    </p>
                  )}
                </div>
              )}

              <button type="submit" disabled={saving || !changed} className="btn-primary w-full sm:w-auto">
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>
        </form>

        <form onSubmit={handlePassword} className="card p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Change password</h3>
            <p className="text-sm text-slate-500">Use at least 6 characters.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Current password</label>
            <input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="input" autoComplete="current-password" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">New password</label>
            <input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="input" autoComplete="new-password" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm new password</label>
            <input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className="input" autoComplete="new-password" required />
          </div>
          <button type="submit" disabled={pwSaving} className="btn-primary w-full sm:w-auto">
            {pwSaving ? "Saving..." : "Change password"}
          </button>
        </form>
      </div>
    </>
  );
}

export default Profile;