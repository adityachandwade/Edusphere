import React, { useContext, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AuthContext } from "../context/AuthContext";
import { Avatar, RoleBadge, PageHeader } from "./ui";
import { API_URL } from "../apiConfig";

function Profile() {
  const { userName, role, setUserName } = useContext(AuthContext);
  const [editMode, setEditMode] = useState(false);
  const [newName, setNewName] = useState(userName);
  const [saving, setSaving] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return toast.error("Name cannot be empty");
    setSaving(true);
    try {
      const res = await axios.put(
        `${API_URL}/api/users/update-profile`,
        { name: newName.trim() },
        { headers: authHeaders() }
      );
      setUserName(res.data.user.name);
      localStorage.setItem("userName", res.data.user.name);
      setEditMode(false);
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

  return (
    <>
      <PageHeader title="Your profile" subtitle="Manage your name and password." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-indigo-600 to-violet-600" />
          <div className="px-6 pb-6">
            <Avatar name={userName || "U"} className="w-20 h-20 text-3xl -mt-10 ring-4 ring-white" />

            {editMode ? (
              <form onSubmit={handleSave} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full name</label>
                  <input value={newName} onChange={(e) => setNewName(e.target.value)} className="input" autoFocus />
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={saving} className="btn-primary">
                    {saving ? "Saving..." : "Save changes"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewName(userName);
                      setEditMode(false);
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4">
                <h3 className="text-xl font-bold text-slate-800">{userName}</h3>
                <div className="mt-2">{role && <RoleBadge role={role} />}</div>
                <button onClick={() => setEditMode(true)} className="btn-secondary mt-5">
                  Edit name
                </button>
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handlePassword} className="card p-6 space-y-4">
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
          <button type="submit" disabled={pwSaving} className="btn-primary">
            {pwSaving ? "Saving..." : "Change password"}
          </button>
        </form>
      </div>
    </>
  );
}

export default Profile;