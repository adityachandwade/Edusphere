import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FiChevronDown, FiKey, FiShield, FiCopy, FiDownload } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";
import { useConfirm } from "../context/ConfirmContext";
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

function Section({ icon: Icon, title, subtitle, open, onToggle, children }) {
  return (
    <div className="border-t border-slate-100">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-3 px-5 sm:px-6 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="grid place-items-center w-10 h-10 rounded-xl bg-slate-100 text-slate-600 shrink-0">
          <Icon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-slate-800">{title}</span>
          {subtitle && <span className="block text-xs text-slate-500">{subtitle}</span>}
        </span>
        <FiChevronDown size={18} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="px-5 sm:px-6 pb-5">{children}</div>}
    </div>
  );
}

function Profile() {
  const { setUserName } = useContext(AuthContext);
  const confirm = useConfirm();

  const [me, setMe] = useState(null);
  const [name, setName] = useState("");
  const [cls, setCls] = useState("");
  const [saving, setSaving] = useState(false);

  const [openSection, setOpenSection] = useState(null); // "password" | "recovery" | null
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const [codesLeft, setCodesLeft] = useState(null);
  const [newCodes, setNewCodes] = useState(null);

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

        if (res.data.role === "admin") {
          const st = await axios.get(`${API_URL}/api/users/recovery-status`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          });
          setCodesLeft(st.data.left);
        }
      } catch (err) {
        toast.error("Failed to load your profile");
      }
    };
    load();
  }, []);

  const isStudent = me?.role === "student";
  const isAdmin = me?.role === "admin";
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
      setOpenSection(null);
      toast.success("Password changed!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setPwSaving(false);
    }
  };

  const createCodes = async () => {
    const password = await confirm({
      title: "Create new recovery codes?",
      message:
        codesLeft > 0
          ? "Your old codes will stop working. Enter your password to continue."
          : "Enter your password to continue.",
      confirmLabel: "Create codes",
      password: true,
    });
    if (!password) return;
    try {
      const res = await axios.post(
        `${API_URL}/api/users/recovery-codes`,
        { password },
        { headers: authHeaders() }
      );
      setNewCodes(res.data.codes);
      setCodesLeft(res.data.codes.length);
      localStorage.removeItem("needsRecoveryCodes");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create codes");
    }
  };

  const codesText = () =>
    `Recovery codes for ${me.email}\nEach code works once. Keep them somewhere safe and private.\n\n${(newCodes || []).join("\n")}\n`;

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(codesText());
      toast.success("Codes copied");
    } catch {
      toast.info("Select the codes and copy them manually.");
    }
  };

  const downloadCodes = () => {
    const url = window.URL.createObjectURL(new Blob([codesText()], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "recovery-codes.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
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
      <PageHeader title="Your profile" subtitle="Your details, password and account security." />

      <div className="card overflow-hidden max-w-2xl">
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

          <form onSubmit={handleSave} className="mt-4 space-y-4">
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
          </form>
        </div>

        <Section
          icon={FiKey}
          title="Change password"
          subtitle="Use at least 6 characters"
          open={openSection === "password"}
          onToggle={() => setOpenSection(openSection === "password" ? null : "password")}
        >
          <form onSubmit={handlePassword} className="space-y-4">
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
        </Section>

        {isAdmin && (
          <Section
            icon={FiShield}
            title="Recovery codes"
            subtitle={codesLeft ? `${codesLeft} unused code${codesLeft === 1 ? "" : "s"}` : "Not created yet"}
            open={openSection === "recovery"}
            onToggle={() => setOpenSection(openSection === "recovery" ? null : "recovery")}
          >
            <p className="text-sm text-slate-500">
              If you forget your password, you can reset it yourself with one of these codes (use "Admin? Reset
              your password" on the login page). Each code works once. Save them somewhere private.
            </p>
            <button onClick={createCodes} className="btn-secondary mt-4 w-full sm:w-auto">
              {codesLeft ? "Create new codes" : "Create my recovery codes"}
            </button>
          </Section>
        )}
      </div>

      {newCodes && (
        <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px]">
          <div className="fade-up w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Your recovery codes</h3>
            <p className="mt-1 text-sm text-slate-500">
              Save these now. They're shown only once, and each works a single time.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-4">
              {newCodes.map((c) => (
                <code key={c} className="font-mono text-sm font-semibold tracking-wider text-slate-800 select-all">
                  {c}
                </code>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={copyCodes} className="btn-secondary flex-1">
                <FiCopy size={16} /> Copy
              </button>
              <button onClick={downloadCodes} className="btn-secondary flex-1">
                <FiDownload size={16} /> Download
              </button>
            </div>
            <button onClick={() => setNewCodes(null)} className="btn-primary w-full mt-2">
              I've saved them
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Profile;