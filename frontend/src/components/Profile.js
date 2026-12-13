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

  const handleSave = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return toast.error("Name cannot be empty");

    setSaving(true);
    try {
      const res = await axios.put(
        `${API_URL}/api/users/update-profile`,
        { name: newName.trim() },
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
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

  return (
    <>
      <PageHeader title="Your profile" subtitle="Manage how your name appears across EduSphere." />

      <div className="card max-w-xl overflow-hidden">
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
                Edit profile
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Profile;