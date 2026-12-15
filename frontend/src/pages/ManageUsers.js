import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiUserPlus, FiTrash2, FiUsers, FiX, FiKey, FiCopy } from "react-icons/fi";
import { PageHeader, SearchBox, Avatar, RoleBadge, EmptyState, userHandle } from "../components/ui";
import ClassSelect from "../components/ClassSelect";
import { CLASS_OPTIONS } from "../utils/accounts";
import { API_URL } from "../apiConfig";

const FILTERS = ["all", "student", "instructor", "admin"];
const emptyForm = { name: "", username: "", email: "", password: "", role: "student", studentClass: "" };

function ManageUsers() {
  const token = localStorage.getItem("token");
  const isSuper = localStorage.getItem("isSuperAdmin") === "1";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("");
  const [creds, setCreds] = useState(null); // { name, label, identifier, password, kind }

  useEffect(() => {
    const load = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(res.data);
      } catch (err) {
        toast.error("Failed to fetch users");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const counts = useMemo(() => {
    const c = { all: users.length, student: 0, instructor: 0, admin: 0 };
    users.forEach((u) => {
      if (c[u.role] !== undefined) c[u.role] += 1;
    });
    return c;
  }, [users]);

  const q = query.trim().toLowerCase();
  const visible = users.filter(
    (u) =>
      (filter === "all" || u.role === filter) &&
      (!classFilter || u.studentClass === classFilter) &&
      `${u.name} ${u.username || ""} ${u.email || ""}`.toLowerCase().includes(q)
  );

  const canManage = (u) => !u.isSuperAdmin && (u.role !== "admin" || isSuper);

  const handleChange = (e) => setFormData((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { name: formData.name, role: formData.role, password: formData.password };
      if (formData.role === "admin") payload.email = formData.email;
      else payload.username = formData.username;
      if (formData.role === "student") payload.studentClass = formData.studentClass;

      const res = await axios.post(`${API_URL}/api/admin/users`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const isAdminRole = formData.role === "admin";
      setCreds({
        name: res.data.name,
        kind: "new",
        label: isAdminRole ? "Email" : "Username",
        identifier: isAdminRole ? res.data.email : res.data.username,
        password: formData.password,
      });
      setUsers((prev) => [...prev, res.data]);
      setFormData(emptyForm);
      setShowForm(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Delete ${user.name}? This can't be undone.`)) return;
    try {
      await axios.delete(`${API_URL}/api/admin/users/${user._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("User deleted");
      setUsers((prev) => prev.filter((u) => u._id !== user._id));
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete user");
    }
  };

  const handleReset = async (user) => {
    if (!window.confirm(`Reset the password for ${user.name}? Their old password will stop working.`)) return;
    try {
      const res = await axios.put(`${API_URL}/api/admin/users/${user._id}/reset-password`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCreds({
        name: user.name,
        kind: "reset",
        label: res.data.username ? "Username" : "Email",
        identifier: res.data.username || res.data.email,
        password: res.data.tempPassword,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    }
  };

  const copyDetails = async () => {
    const centre = localStorage.getItem("centreName") || "EduSphere";
    const text =
      `${centre} login\n` +
      `${creds.label}: ${creds.identifier}\n` +
      `${creds.kind === "reset" ? "Temporary password" : "Password"}: ${creds.password}\n` +
      `Log in at: ${window.location.origin}/login`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Login details copied");
    } catch {
      toast.info("Select the details and copy them manually.");
    }
  };

  return (
    <>
      <PageHeader
        title="Manage users"
        subtitle={`${users.length} user${users.length === 1 ? "" : "s"} on the platform`}
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary w-full sm:w-auto">
              <FiUserPlus size={16} /> Add user
            </button>
          )
        }
      />

      {showForm && (
        <div className="card p-5 sm:p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800">Add a new user</h3>
            <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600" aria-label="Close form">
              <FiX size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input name="name" value={formData.name} onChange={handleChange} placeholder="Full name" className="input" required />
            <select name="role" value={formData.role} onChange={handleChange} className="input">
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              {isSuper && <option value="admin">Admin</option>}
            </select>

            {formData.role === "admin" ? (
              <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Email (admins log in with this)" className="input" required />
            ) : (
              <input
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="Username (they log in with this)"
                className="input"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
              />
            )}

            {formData.role === "student" ? (
              <ClassSelect value={formData.studentClass} onChange={handleChange} placeholder="Class (optional)" />
            ) : (
              <div className="hidden md:block" />
            )}

            <input
              name="password"
              type="text"
              value={formData.password}
              onChange={handleChange}
              placeholder="Starting password (min 6 characters)"
              className="input md:col-span-2"
              minLength={6}
              required
            />
            <p className="md:col-span-2 text-xs text-slate-500 -mt-2">
              They'll be asked to choose their own password the first time they log in.
            </p>

            <div className="md:col-span-2 flex gap-3">
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? "Adding..." : "Add user"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1 max-w-full">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-sm font-semibold capitalize transition-colors ${
                filter === f ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f} <span className={filter === f ? "text-indigo-200" : "text-slate-400"}>{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="input sm:!w-auto">
            <option value="">All classes</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <SearchBox value={query} onChange={setQuery} placeholder="Search name or username..." />
        </div>
      </div>

      {loading ? (
        <div className="card p-6 animate-pulse space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-slate-100 rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState icon={FiUsers} title="No users found" text="Try a different search or filter." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-cards min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Class</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="cell-primary px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">{u.name}</p>
                          <p className="text-xs text-slate-500 break-all">{userHandle(u)}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Role" className="px-5 py-3"><RoleBadge role={u.role} superAdmin={u.isSuperAdmin} /></td>
                    <td data-label="Class" className="px-5 py-3 text-slate-600">{u.studentClass || "—"}</td>
                    <td data-label="Joined" className="px-5 py-3 text-slate-500">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      {canManage(u) ? (
                        <>
                          <button
                            onClick={() => handleReset(u)}
                            className="inline-grid place-items-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                            aria-label={`Reset password for ${u.name}`}
                            title="Reset password"
                          >
                            <FiKey size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            className="inline-grid place-items-center w-11 h-11 sm:w-9 sm:h-9 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            aria-label={`Delete ${u.name}`}
                            title="Delete user"
                          >
                            <FiTrash2 size={16} />
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Protected</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {creds && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4" onClick={() => setCreds(null)}>
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-slate-900">
              {creds.kind === "reset" ? "Password reset" : "Account created"}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Login details for {creds.name}. The password is shown only now.
            </p>

            <dl className="mt-4 rounded-2xl bg-slate-50 divide-y divide-slate-200/70">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-slate-500">{creds.label}</dt>
                <dd className="font-mono text-sm font-semibold text-slate-800 break-all text-right select-all">{creds.identifier}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-sm text-slate-500">{creds.kind === "reset" ? "Temporary password" : "Password"}</dt>
                <dd className="font-mono text-base font-semibold tracking-wider text-slate-800 select-all">{creds.password}</dd>
              </div>
            </dl>

            <p className="mt-3 text-xs text-slate-500">They'll be asked to set their own password after logging in.</p>

            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2">
              <button onClick={() => setCreds(null)} className="btn-secondary flex-1">Done</button>
              <button onClick={copyDetails} className="btn-primary flex-1">
                <FiCopy size={16} /> Copy login details
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ManageUsers;